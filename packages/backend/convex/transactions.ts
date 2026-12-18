import { getProfile } from "./profiles";
import { addDays, formatCents, isEarlyIncomeWindow } from "../shared/format";
import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import {
	applyIncome,
	type EnvelopeAmounts,
	subtractAmounts,
	ZERO_AMOUNTS,
	requireOpenCycle,
	requireWritableOpenCycle,
} from "./cycles";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";
import { deleteEmbedding, refreshEmbedding } from "./embeddings";
import { envelope, extraType, movementKind, spendable } from "./schema";

const AMOUNT_KEYS = {
	needs: "needsCents",
	wants: "wantsCents",
	savings: "savingsCents",
} as const;

const BAD_INPUT = "Revisa los datos e inténtalo otra vez.";
export const NOTE_MAX = 40;
export const amountSchema = z
	.int(BAD_INPUT)
	.check(z.positive(BAD_INPUT), z.maximum(100_000_000, "El monto máximo es S/ 1 000 000"));
const movement = z.object({
	amountCents: amountSchema,
	note: z.optional(z.string().check(z.trim(), z.maxLength(NOTE_MAX, BAD_INPUT))),
});
type TxKind = Doc<"transactions">["kind"];

const NOT_FOUND = "No encontramos este dato.";
const INCOME_ALREADY_SAVED = "Ya usaste parte de este ingreso en tu ahorro.";
const savingOverAhorro = (max: number) =>
	`Solo tienes S/ ${formatCents(max)} para este ahorro. Baja el monto.`;
async function requireOwnOpenRow(ctx: MutationCtx, id: Id<"transactions">, expected: TxKind) {
	const open = await requireWritableOpenCycle(ctx);
	const row = await ctx.db.get("transactions", id);
	if (
		!row ||
		row.userId !== open.userId ||
		row.kind !== expected ||
		row.cycleId !== open.cycle._id
	) {
		throw new ConvexError(NOT_FOUND);
	}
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
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
		const key = AMOUNT_KEYS[envelope];
		const cleanNote = result.data.note || undefined;
		const id = await ctx.db.insert("transactions", {
			kind: "expense",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			envelope,
			note: cleanNote,
		});
		await refreshEmbedding(ctx, id, cleanNote);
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
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
		const oldKey = AMOUNT_KEYS[row.envelope];
		const newKey = AMOUNT_KEYS[envelope];
		let envelopes = patchEnvelope(cycle.envelopes, oldKey, row.amountCents);
		envelopes = patchEnvelope(envelopes, newKey, -amountCents);
		const cleanNote = result.data.note || undefined;
		await ctx.db.patch("transactions", id, { amountCents, envelope, note: cleanNote });
		await ctx.db.patch("cycles", cycle._id, { envelopes });
		await refreshEmbedding(ctx, id, cleanNote);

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
		await deleteEmbedding(ctx, id);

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
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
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
		const cleanNote = result.data.note || undefined;
		const id = await ctx.db.insert("transactions", {
			kind: "income",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			extraType: extra?.type,
			toSavings: extra?.toSavings,
			forNextCycle: forNextCycle || undefined,
			allocation,
			note: cleanNote,
		});
		await refreshEmbedding(ctx, id, cleanNote);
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
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
		const { envelopes, allocation } = applyIncome(
			subtractAmounts(cycle.envelopes, row.forNextCycle ? ZERO_AMOUNTS : row.allocation),
			amountCents,
			cycle.split,
			row.toSavings,
		);
		if (envelopes.savingsCents < 0) throw new ConvexError(INCOME_ALREADY_SAVED);
		const cleanNote = result.data.note || undefined;
		await ctx.db.patch("transactions", id, { amountCents, allocation, note: cleanNote });
		if (!row.forNextCycle) await ctx.db.patch("cycles", cycle._id, { envelopes });
		await refreshEmbedding(ctx, id, cleanNote);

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
		await deleteEmbedding(ctx, id);

		return null;
	},
});
/** Without `goalId` it is free savings: it counts in `goals.list` as `freeCents`. */
export const addSaving = mutation({
	args: {
		amountCents: v.number(),
		goalId: v.optional(v.id("goals")),
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { amountCents, goalId, note }) => {
		const { userId, cycle, today } = await requireWritableOpenCycle(ctx);
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
		if (amountCents > cycle.envelopes.savingsCents)
			throw new ConvexError(savingOverAhorro(cycle.envelopes.savingsCents));

		if (goalId) {
			const goal = await ctx.db.get("goals", goalId);
			if (!goal || goal.userId !== userId) throw new ConvexError(NOT_FOUND);
		}
		const cleanNote = result.data.note || undefined;
		const id = await ctx.db.insert("transactions", {
			kind: "saving",
			cycleId: cycle._id,
			userId,
			amountCents,
			date: today,
			goalId,
			note: cleanNote,
		});
		await refreshEmbedding(ctx, id, cleanNote);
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
		const result = movement.safeParse({ amountCents, note });
		if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
		if (amountCents > max) throw new ConvexError(savingOverAhorro(max));
		const cleanNote = result.data.note || undefined;
		await moveSaving(ctx, cycle, row, amountCents);
		await ctx.db.patch("transactions", id, { amountCents, note: cleanNote });
		await refreshEmbedding(ctx, id, cleanNote);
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
		await deleteEmbedding(ctx, id);

		return null;
	},
});
function newestFirst(a: Doc<"transactions">, b: Doc<"transactions">) {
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
		if (!z.iso.date().safeParse(today).success || !limitSchema.safeParse(limit).success)
			throw new ConvexError(BAD_INPUT);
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
