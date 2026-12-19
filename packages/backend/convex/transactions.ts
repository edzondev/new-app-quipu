import { getProfile, requireUser } from "./profiles";
import { addDays, formatCents, isEarlyIncomeWindow } from "../shared/format";
import { ConvexError, type Infer, v } from "convex/values";
import * as z from "zod/mini";
import {
	addAmounts,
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
import { hasPlus } from "./model/plus";
import { NEED_PLUS } from "../shared/messages";
import { amounts, envelope, extraType, movementKind, spendable } from "./schema";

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
export const savingOverAhorro = (max: number) =>
	`Solo tienes S/ ${formatCents(max)} para este ahorro. Baja el monto.`;
async function requireOwnOpenRow(ctx: MutationCtx, id: Id<"transactions">, expected?: TxKind) {
	const open = await requireWritableOpenCycle(ctx);
	const row = await ctx.db.get("transactions", id);
	if (
		!row ||
		row.userId !== open.userId ||
		(expected && row.kind !== expected) ||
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

type OpenCycle = Awaited<ReturnType<typeof requireWritableOpenCycle>>;
type Fields = { amountCents: number; note?: string };

/** The amount and the concept as they are saved. */
function checkMovement({ amountCents, note }: Fields) {
	const result = movement.safeParse({ amountCents, note });
	if (!result.success) throw new ConvexError(result.error.issues[0]?.message ?? BAD_INPUT);
	return { amountCents, note: result.data.note || undefined };
}

// The three ways to save a movement. They read `cycle.envelopes` as it came: whoever saves several
// gives each one the cycle the previous one left.

async function insertExpense(
	ctx: MutationCtx,
	{ userId, cycle, today }: OpenCycle,
	{ envelope, ...fields }: Fields & { envelope: Infer<typeof spendable> },
) {
	const { amountCents, note } = checkMovement(fields);
	const id = await ctx.db.insert("transactions", {
		kind: "expense",
		cycleId: cycle._id,
		userId,
		amountCents,
		date: today,
		envelope,
		note,
	});
	await refreshEmbedding(ctx, id, note);
	await ctx.db.patch("cycles", cycle._id, {
		envelopes: patchEnvelope(cycle.envelopes, AMOUNT_KEYS[envelope], -amountCents),
	});
	return id;
}

async function insertIncome(
	ctx: MutationCtx,
	{ userId, cycle, today }: OpenCycle,
	{
		extra,
		forNextCycle: chosen,
		allocation: given,
		...fields
	}: Fields & {
		extra?: { type: Infer<typeof extraType>; toSavings: boolean };
		forNextCycle?: boolean;
		allocation?: EnvelopeAmounts;
	},
) {
	const { amountCents, note } = checkMovement(fields);
	const plan = (await getProfile(ctx, userId))?.plan;
	if (!plan) throw new ConvexError(BAD_INPUT);
	const forNextCycle =
		!extra && isEarlyIncomeWindow(plan.cadence, today, cycle.endDate) && chosen !== false;
	const allocation =
		given ?? applyIncome(ZERO_AMOUNTS, amountCents, cycle.split, extra?.toSavings).allocation;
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
		note,
	});
	await refreshEmbedding(ctx, id, note);
	if (!forNextCycle)
		await ctx.db.patch("cycles", cycle._id, { envelopes: addAmounts(cycle.envelopes, allocation) });
	return id;
}

export async function insertSaving(
	ctx: MutationCtx,
	{ userId, cycle, today }: OpenCycle,
	{ goalId, ...fields }: Fields & { goalId?: Id<"goals"> },
) {
	const { amountCents, note } = checkMovement(fields);
	if (amountCents > cycle.envelopes.savingsCents)
		throw new ConvexError(savingOverAhorro(cycle.envelopes.savingsCents));
	if (goalId) {
		const goal = await ctx.db.get("goals", goalId);
		if (!goal || goal.userId !== userId) throw new ConvexError(NOT_FOUND);
	}
	const id = await ctx.db.insert("transactions", {
		kind: "saving",
		cycleId: cycle._id,
		userId,
		amountCents,
		date: today,
		goalId,
		note,
	});
	await refreshEmbedding(ctx, id, note);
	await ctx.db.patch("cycles", cycle._id, {
		envelopes: patchEnvelope(cycle.envelopes, "savingsCents", -amountCents),
	});
	return id;
}

export const addExpense = mutation({
	args: {
		amountCents: v.number(),
		envelope: spendable,
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, expense) => {
		const open = await requireWritableOpenCycle(ctx);
		await insertExpense(ctx, open, expense);
		return null;
	},
});

export const MAX_AT_ONCE = 20;
const cents = z.int().check(z.nonnegative());
const allocationSchema = z.object({ needsCents: cents, wantsCents: cents, savingsCents: cents });
const common = {
	amountCents: v.number(),
	note: v.optional(v.string()),
	/** Today unless it is said: a deleted movement comes back to its own day. */
	date: v.optional(v.string()),
};

/**
 * Saves the movements of one phrase: all of them, or none if one cannot be saved. It gives their ids,
 * in the order they were saved, for «Deshacer», which deletes them. It also brings back a deleted movement, with the day and, for an
 * income, the allocation that `list` gave.
 */
export const addMovements = mutation({
	args: {
		movements: v.array(
			v.union(
				v.object({ ...common, kind: v.literal("expense"), envelope: spendable }),
				v.object({ ...common, kind: v.literal("saving"), goalId: v.optional(v.id("goals")) }),
				v.object({
					...common,
					kind: v.literal("income"),
					extra: v.optional(v.object({ type: extraType, toSavings: v.boolean() })),
					forNextCycle: v.optional(v.boolean()),
					allocation: v.optional(amounts),
				}),
			),
		),
		/** A notice of the bank, read on the phone: noting it is Quipu Plus. */
		source: v.optional(v.literal("bank")),
	},
	returns: v.array(v.id("transactions")),
	handler: async (ctx, { movements, source }) => {
		const { _id: userId } = await requireUser(ctx);
		if (movements.length < 1 || movements.length > MAX_AT_ONCE) throw new ConvexError(BAD_INPUT);
		if (source === "bank" && !(await hasPlus(ctx, userId))) throw new ConvexError(NEED_PLUS);
		const { cycle: first, today } = await requireWritableOpenCycle(ctx, movements.length);
		const ids = [];
		// The incomes first: «ahorré 200 y me pagaron 2500» saves out of what was just paid.
		const ordered = [
			...movements.filter(({ kind }) => kind === "income"),
			...movements.filter(({ kind }) => kind !== "income"),
		];
		for (const { date = today, ...movement } of ordered) {
			if (!z.iso.date().safeParse(date).success || date > today) throw new ConvexError(BAD_INPUT);
			// An income of the last days of the cycle before is in this one with its own day. Monthly
			// cycles have the longest window.
			const inCycle =
				movement.kind === "income"
					? isEarlyIncomeWindow("monthly", date, addDays(first.startDate, -1))
					: date >= first.startDate;
			if (!inCycle) throw new ConvexError(BAD_INPUT);
			// The one before changed the envelopes.
			const cycle = await ctx.db.get("cycles", first._id);
			if (!cycle) throw new Error("Missing cycle");
			const open = { userId, cycle, today: date };
			if (movement.kind === "expense") ids.push(await insertExpense(ctx, open, movement));
			else if (movement.kind === "saving") ids.push(await insertSaving(ctx, open, movement));
			else {
				const { allocation } = movement;
				if (
					allocation &&
					(!allocationSchema.safeParse(allocation).success ||
						allocation.needsCents + allocation.wantsCents + allocation.savingsCents !==
							movement.amountCents)
				)
					throw new ConvexError(BAD_INPUT);
				ids.push(await insertIncome(ctx, open, movement));
			}
		}
		return ids;
	},
});

/**
 * Edits a spend. Its envelope can also be Ahorro: there it becomes a saving, which is how money set
 * aside is kept, and it becomes an expense again when it leaves.
 */
export const updateExpense = mutation({
	args: {
		id: v.id("transactions"),
		amountCents: v.number(),
		envelope,
		note: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { id, envelope, ...fields }) => {
		const { cycle, row } = await requireOwnOpenRow(ctx, id);
		if (row.kind === "income") throw new ConvexError(NOT_FOUND);
		const { amountCents, note } = checkMovement(fields);
		const oldKey = row.kind === "expense" ? AMOUNT_KEYS[row.envelope] : "savingsCents";
		const without = patchEnvelope(cycle.envelopes, oldKey, row.amountCents);
		if (envelope === "savings" && amountCents > without.savingsCents)
			throw new ConvexError(savingOverAhorro(without.savingsCents));
		const kept = { userId: row.userId, cycleId: row.cycleId, date: row.date, amountCents, note };
		await ctx.db.replace(
			"transactions",
			id,
			envelope === "savings"
				? { ...kept, kind: "saving", goalId: row.kind === "saving" ? row.goalId : undefined }
				: { ...kept, kind: "expense", envelope },
		);
		await ctx.db.patch("cycles", cycle._id, {
			envelopes: patchEnvelope(without, AMOUNT_KEYS[envelope], -amountCents),
		});
		await refreshEmbedding(ctx, id, note, row.note);

		return null;
	},
});

/** Deletes a movement of the open cycle, and its envelopes go back to how they were without it. */
async function deleteRow(
	ctx: MutationCtx,
	{ cycle, row }: Awaited<ReturnType<typeof requireOwnOpenRow>>,
) {
	let { envelopes } = cycle;
	if (row.kind === "income") {
		if (!row.forNextCycle) envelopes = envelopesWithoutIncome(envelopes, row.allocation);
	} else {
		const key = row.kind === "expense" ? AMOUNT_KEYS[row.envelope] : "savingsCents";
		envelopes = patchEnvelope(envelopes, key, row.amountCents);
	}
	await ctx.db.patch("cycles", cycle._id, { envelopes });
	await ctx.db.delete("transactions", row._id);
	await deleteEmbedding(ctx, row._id);
}

/** Deletes any movements, all or none: «Eliminar», and «Deshacer» with the ids of `addMovements`. */
export const deleteMovements = mutation({
	args: { ids: v.array(v.id("transactions")) },
	returns: v.null(),
	handler: async (ctx, { ids }) => {
		await requireUser(ctx);
		if (ids.length < 1 || ids.length > MAX_AT_ONCE) throw new ConvexError(BAD_INPUT);
		// The last one first: a saving may have used the Ahorro of an income noted before it.
		for (const id of [...ids].reverse()) await deleteRow(ctx, await requireOwnOpenRow(ctx, id));
		return null;
	},
});

export const deleteExpense = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const own = await requireOwnOpenRow(ctx, id, "expense");
		await deleteRow(ctx, own);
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
	handler: async (ctx, income) => {
		const open = await requireWritableOpenCycle(ctx);
		await insertIncome(ctx, open, income);
		return null;
	},
});

/**
 * The new amount goes where the old one went, in the same proportions: the reparto may have changed
 * since, and correcting an income must not move what was already split.
 */
function reallocate(
	{ amountCents: old, allocation }: Extract<Doc<"transactions">, { kind: "income" }>,
	amountCents: number,
): EnvelopeAmounts {
	if (amountCents === old) return allocation;
	const wantsCents = Math.floor((amountCents * allocation.wantsCents) / old);
	const savingsCents = Math.floor((amountCents * allocation.savingsCents) / old);
	return { needsCents: amountCents - wantsCents - savingsCents, wantsCents, savingsCents };
}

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
		const allocation = reallocate(row, amountCents);
		const envelopes = addAmounts(
			subtractAmounts(cycle.envelopes, row.forNextCycle ? ZERO_AMOUNTS : row.allocation),
			allocation,
		);
		if (envelopes.savingsCents < 0) throw new ConvexError(INCOME_ALREADY_SAVED);
		const cleanNote = result.data.note || undefined;
		await ctx.db.patch("transactions", id, { amountCents, allocation, note: cleanNote });
		if (!row.forNextCycle) await ctx.db.patch("cycles", cycle._id, { envelopes });
		await refreshEmbedding(ctx, id, cleanNote, row.note);

		return null;
	},
});

export const deleteIncome = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const own = await requireOwnOpenRow(ctx, id, "income");
		await deleteRow(ctx, own);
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
	handler: async (ctx, saving) => {
		const open = await requireWritableOpenCycle(ctx);
		await insertSaving(ctx, open, saving);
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
		await refreshEmbedding(ctx, id, cleanNote, row.note);
		return null;
	},
});

export const deleteSaving = mutation({
	args: { id: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const own = await requireOwnOpenRow(ctx, id, "saving");
		await deleteRow(ctx, own);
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
				extraType: v.union(extraType, v.null()),
				toSavings: v.boolean(),
				allocation: v.union(amounts, v.null()),
				startsOn: v.union(v.string(), v.null()),
			}),
		),
	}),
	handler: async (ctx, { today, limit }) => {
		if (!z.iso.date().safeParse(today).success || !limitSchema.safeParse(limit).success)
			throw new ConvexError(BAD_INPUT);
		const { cycle } = await requireOpenCycle(ctx, today);
		const own = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.order("desc")
			.take(MAX_LISTED);
		// Cut once in order: a movement brought back with «Deshacer» is new, with an older day.
		const rows = own.sort(newestFirst).slice(0, limit);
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
				extraType: (row.kind === "income" && row.extraType) || null,
				toSavings: row.kind === "income" && row.toSavings === true,
				allocation: row.kind === "income" ? row.allocation : null,
				startsOn: row.kind === "income" && row.forNextCycle ? addDays(cycle.endDate, 1) : null,
			})),
		};
	},
});

const CSV_KIND = { expense: "Gasto", income: "Ingreso", saving: "Ahorro" } as const;
const CSV_ENVELOPE = { needs: "Necesidades", wants: "Gustos" } as const;
// A spreadsheet runs a cell that starts with one of these as a formula, full-width forms included.
const FORMULA_START = /^[=+\-@\t\r\n＝＋－＠]/;

/** One CSV cell: quoted, its quotes doubled, and a formula kept as text with an apostrophe (OWASP). */
function csvCell(text: string) {
	const safe = FORMULA_START.test(text) ? `'${text}` : text;
	return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * The signed-in person's whole history as CSV, newest first, for Exportar mis datos. Null when
 * there is nothing yet. Only their own: the server reads the session, never an id from the app.
 * With a BOM, so Excel shows the accents; amounts without sign, with a dot.
 */
export const exportCsv = query({
	args: {},
	returns: v.union(v.string(), v.null()),
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		// The whole history, never cut: a query reads up to 32 000 rows, years of movements.
		const rows: Doc<"transactions">[] = [];
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_userId_kind_date", (q) => q.eq("userId", userId)))
			rows.push(row);
		if (rows.length === 0) return null;
		const goalNames = new Map<Id<"goals">, string>();
		for await (const goal of ctx.db
			.query("goals")
			.withIndex("by_userId", (q) => q.eq("userId", userId)))
			goalNames.set(goal._id, goal.name);
		const lines = rows.sort(newestFirst).map((row) => {
			// A saving put into a goal has no concept of its own: its goal says what it is for.
			const goal = row.kind === "saving" && row.goalId ? goalNames.get(row.goalId) : undefined;
			return [
				row.date,
				CSV_KIND[row.kind],
				row.kind === "expense" ? CSV_ENVELOPE[row.envelope] : "",
				row.note ?? goal ?? "",
				(row.amountCents / 100).toFixed(2),
			]
				.map(csvCell)
				.join(",");
		});
		const header = ["Fecha", "Tipo", "Sobre", "Concepto", "Monto"].map(csvCell).join(",");
		return `\uFEFF${[header, ...lines].join("\r\n")}\r\n`;
	},
});
