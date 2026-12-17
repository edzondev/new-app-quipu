import { getProfile } from "./profiles";
import { formatCents } from "../shared/budget";
import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import {
	AMOUNT_KEYS,
	applyIncome,
	type EnvelopeAmounts,
	noteSchema,
	subtractAmounts,
	ZERO_AMOUNTS,
} from "../shared/budget";
import { addDays, isEarlyIncomeWindow, isoDateSchema } from "../shared/dates";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";
import { requireOpenCycle, requireWritableOpenCycle } from "./model/cycles";
import { BAD_INPUT, parseInput, parseMovementCents } from "./model/input";
import { envelope, extraType, movementKind, spendable } from "./schema";

type TxKind = Doc<"transactions">["kind"];

const NOT_FOUND = "No encontramos este dato.";
const NOT_AUTHOR = "Solo quien lo registró puede cambiarlo.";
const INCOME_ALREADY_SAVED = "Ya usaste parte de este ingreso en tu ahorro.";
const savingOverAhorro = (max: number) =>
	`Solo tienes S/ ${formatCents(max)} para este ahorro. Baja el monto.`;
async function requireOwnOpenRow(ctx: MutationCtx, id: Id<"transactions">, expected: TxKind) {
	const open = await requireWritableOpenCycle(ctx);
	const row = await ctx.db.get("transactions", id);
	if (!row || row.kind !== expected || row.cycleId !== open.cycle._id) {
		throw new ConvexError(NOT_FOUND);
	}
	if (row.userId !== open.userId) throw new ConvexError(NOT_AUTHOR);
	return { ...open, row };
}

function patchEnvelope(
	envelopes: EnvelopeAmounts,
	key: keyof EnvelopeAmounts,
	delta: number,
): EnvelopeAmounts {
	return { ...envelopes, [key]: envelopes[key] + delta };
}

function envelopesWithoutIncome(
	envelopes: EnvelopeAmounts,
	allocation: EnvelopeAmounts,
): EnvelopeAmounts {
	const without = subtractAmounts(envelopes, allocation);
	if (without.savingsCents < 0) throw new ConvexError(INCOME_ALREADY_SAVED);
	return without;
}

export const addExpense = mutation({
	args: {
		amountCents: v.number(),
		envelope: spendable,
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { amountCents, envelope, note }) => {
		const { userId, cycle, today } = await requireWritableOpenCycle(ctx);
		parseMovementCents(amountCents);
		const key = AMOUNT_KEYS[envelope];
		await ctx.db.insert("transactions", {
			kind: "expense",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			envelope,
			note: parseInput(noteSchema, note),
		});
		await ctx.db.patch("cycles", cycle._id, {
			envelopes: patchEnvelope(cycle.envelopes, key, -amountCents),
		});
		return null;
	},
});

export const updateExpense = mutation({
	args: {
		id: v.id("transactions"),
		amountCents: v.number(),
		envelope: spendable,
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { id, amountCents, envelope, note }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "expense");
		if (row.kind !== "expense") throw new ConvexError(NOT_FOUND);
		parseMovementCents(amountCents);
		const oldKey = AMOUNT_KEYS[row.envelope];
		const newKey = AMOUNT_KEYS[envelope];
		let envelopes = patchEnvelope(cycle.envelopes, oldKey, row.amountCents);
		envelopes = patchEnvelope(envelopes, newKey, -amountCents);
		await ctx.db.patch("transactions", id, {
			amountCents,
			envelope,
			note: parseInput(noteSchema, note),
		});
		await ctx.db.patch("cycles", cycle._id, { envelopes });

		return null;
	},
});

export const deleteExpense = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "expense");
		if (row.kind !== "expense") throw new ConvexError(NOT_FOUND);
		const key = AMOUNT_KEYS[row.envelope];
		await ctx.db.patch("cycles", cycle._id, {
			envelopes: patchEnvelope(cycle.envelopes, key, row.amountCents),
		});
		await ctx.db.delete("transactions", id);

		return null;
	},
});

/**
 * Without `extra` it is income "Para este ciclo". Inside the early window it goes to the next cycle
 * unless `forNextCycle` is false.
 */
export const addIncome = mutation({
	args: {
		amountCents: v.number(),
		extra: v.optional(v.object({ type: extraType, toSavings: v.boolean() })),
		forNextCycle: v.optional(v.boolean()),
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { amountCents, extra, forNextCycle: chosen, note }) => {
		const { userId, cycle, today } = await requireWritableOpenCycle(ctx);
		parseMovementCents(amountCents);
		const plan = (await getProfile(ctx, userId))?.plan;
		if (!plan) throw new ConvexError(BAD_INPUT);
		const forNextCycle =
			!extra && isEarlyIncomeWindow(plan.cadence, today, cycle.endDate) && chosen !== false;
		const { envelopes, allocation } = applyIncome(
			cycle.envelopes,
			amountCents,
			cycle.split,
			extra?.toSavings,
		);
		await ctx.db.insert("transactions", {
			kind: "income",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			extraType: extra?.type,
			toSavings: extra?.toSavings,
			forNextCycle: forNextCycle || undefined,
			allocation,
			note: parseInput(noteSchema, note),
		});
		if (!forNextCycle) await ctx.db.patch("cycles", cycle._id, { envelopes });
		return null;
	},
});

export const updateIncome = mutation({
	args: {
		id: v.id("transactions"),
		amountCents: v.number(),
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { id, amountCents, note }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "income");
		if (row.kind !== "income") throw new ConvexError(NOT_FOUND);
		parseMovementCents(amountCents);
		const { envelopes, allocation } = applyIncome(
			subtractAmounts(cycle.envelopes, row.forNextCycle ? ZERO_AMOUNTS : row.allocation),
			amountCents,
			cycle.split,
			row.toSavings,
		);
		if (envelopes.savingsCents < 0) throw new ConvexError(INCOME_ALREADY_SAVED);
		await ctx.db.patch("transactions", id, {
			amountCents,
			allocation,
			note: parseInput(noteSchema, note),
		});
		if (!row.forNextCycle) await ctx.db.patch("cycles", cycle._id, { envelopes });

		return null;
	},
});

export const deleteIncome = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "income");
		if (row.kind !== "income") throw new ConvexError(NOT_FOUND);
		if (!row.forNextCycle) {
			await ctx.db.patch("cycles", cycle._id, {
				envelopes: envelopesWithoutIncome(cycle.envelopes, row.allocation),
			});
		}
		await ctx.db.delete("transactions", id);

		return null;
	},
});
export const addSaving = mutation({
	args: {
		amountCents: v.number(),
		goalId: v.id("goals"),
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { amountCents, goalId, note }) => {
		const { userId, cycle, today } = await requireWritableOpenCycle(ctx);
		parseMovementCents(amountCents);
		if (amountCents > cycle.envelopes.savingsCents)
			throw new ConvexError(savingOverAhorro(cycle.envelopes.savingsCents));

		const goal = await ctx.db.get("goals", goalId);
		if (!goal || goal.userId !== userId) throw new ConvexError(NOT_FOUND);
		await ctx.db.insert("transactions", {
			kind: "saving",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			goalId,
			note: parseInput(noteSchema, note),
		});
		await ctx.db.patch("cycles", cycle._id, {
			envelopes: patchEnvelope(cycle.envelopes, "savingsCents", -amountCents),
		});
		return null;
	},
});

async function moveSaving(
	ctx: MutationCtx,
	cycle: Doc<"cycles">,
	row: Extract<Doc<"transactions">, { kind: "saving" }>,
	newCents: number,
) {
	const delta = newCents - row.amountCents;
	await ctx.db.patch("cycles", cycle._id, {
		envelopes: patchEnvelope(cycle.envelopes, "savingsCents", -delta),
	});
}
export const updateSaving = mutation({
	args: {
		id: v.id("transactions"),
		amountCents: v.number(),
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { id, amountCents, note }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "saving");
		if (row.kind !== "saving") throw new ConvexError(NOT_FOUND);
		const max = cycle.envelopes.savingsCents + row.amountCents;
		parseMovementCents(amountCents);
		if (amountCents > max) throw new ConvexError(savingOverAhorro(max));
		const cleanNote = parseInput(noteSchema, note);
		await moveSaving(ctx, cycle, row, amountCents);
		await ctx.db.patch("transactions", id, { amountCents, note: cleanNote });
		return null;
	},
});

export const deleteSaving = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id, "saving");
		if (row.kind !== "saving") throw new ConvexError(NOT_FOUND);
		await moveSaving(ctx, cycle, row, 0);
		await ctx.db.delete("transactions", id);

		return null;
	},
});
export function newestFirst(a: Doc<"transactions">, b: Doc<"transactions">) {
	return b.date.localeCompare(a.date) || b._creationTime - a._creationTime;
}

const MAX_LISTED = 500;
const limitSchema = z.optional(z.int().check(z.positive(), z.maximum(MAX_LISTED)));
export const list = query({
	args: { today: v.string(), limit: v.optional(v.number()) },
	returns: v.object({
		startDate: v.string(),
		endDate: v.string(),
		rows: v.array(
			v.object({
				id: v.id("transactions"),
				kind: movementKind,
				amountCents: v.number(),
				date: v.string(),
				note: v.union(v.string(), v.null()),
				envelope: v.union(envelope, v.null()),
				goalId: v.union(v.id("goals"), v.null()),
				extra: v.boolean(),
				startsOn: v.union(v.string(), v.null()),
			}),
		),
	}),
	handler: async (ctx, { today, limit }) => {
		parseInput(isoDateSchema, today);
		parseInput(limitSchema, limit);
		const { cycle } = await requireOpenCycle(ctx, today);
		const take = limit ?? MAX_LISTED;
		const own = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.order("desc")
			.take(take);
		const rows = own.sort(newestFirst);
		return {
			startDate: cycle.startDate,
			endDate: cycle.endDate,
			rows: rows.map((row) => ({
				id: row._id,
				kind: row.kind,
				amountCents: row.amountCents,
				date: row.date,
				note: row.note ?? null,
				envelope:
					row.kind === "expense"
						? row.envelope
						: row.kind === "saving"
							? ("savings" as const)
							: null,
				goalId: (row.kind === "saving" && row.goalId) || null,
				extra: row.kind === "income" && row.extraType !== undefined,
				startsOn: row.kind === "income" && row.forNextCycle ? addDays(cycle.endDate, 1) : null,
			})),
		};
	},
});
