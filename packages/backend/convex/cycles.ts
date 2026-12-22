import { ConvexError, v, type Infer } from "convex/values";
import { amounts, type plan, spendable, split } from "./schema";
import { mutation, type QueryCtx, type MutationCtx } from "./_generated/server";
import {
	addDays,
	daysBetween,
	fromUtc,
	getLimaDate,
	isEarlyIncomeWindow,
	splitIncome,
	toUtc,
} from "../shared/format";
import type { Doc, Id } from "./_generated/dataModel";
import { getProfile, requireUser } from "./profiles";

import { limitWrites } from "./rateLimits";
type Plan = Infer<typeof plan>;
type Split = Infer<typeof split>;
type Cadence = Plan["cadence"];
type CycleStartDay = Plan["cycleStartDay"];

export type EnvelopeAmounts = Infer<typeof amounts>;
export const ZERO_AMOUNTS: EnvelopeAmounts = {
	needsCents: 0,
	wantsCents: 0,
	savingsCents: 0,
};

export function addAmounts(base: EnvelopeAmounts, delta: EnvelopeAmounts): EnvelopeAmounts {
	return {
		needsCents: base.needsCents + delta.needsCents,
		wantsCents: base.wantsCents + delta.wantsCents,
		savingsCents: base.savingsCents + delta.savingsCents,
	};
}

export function subtractAmounts(base: EnvelopeAmounts, delta: EnvelopeAmounts): EnvelopeAmounts {
	return {
		needsCents: base.needsCents - delta.needsCents,
		wantsCents: base.wantsCents - delta.wantsCents,
		savingsCents: base.savingsCents - delta.savingsCents,
	};
}

// A new income adds only its own share under the current split; free money already there stays.
export function applyIncome(
	envelopes: EnvelopeAmounts,
	amountCents: number,
	split: Split,
	toSavings = false,
): { envelopes: EnvelopeAmounts; allocation: EnvelopeAmounts } {
	const allocation = toSavings
		? { ...ZERO_AMOUNTS, savingsCents: amountCents }
		: splitIncome(amountCents, split);
	return { envelopes: addAmounts(envelopes, allocation), allocation };
}

// month is 0-based and may overflow (-1, 12); Date.UTC rolls the year.
export function dayInMonth(year: number, month: number, day: number | "last"): string {
	const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return fromUtc(Date.UTC(year, month, day === "last" ? lastDay : Math.min(day, lastDay)));
}

export function getCycleRange(cadence: Cadence, startDay: CycleStartDay, date: string) {
	if (cadence === "weekly") {
		const weekday = new Date(toUtc(date)).getUTCDay();
		const startDate = addDays(date, -((weekday - Number(startDay) + 7) % 7));
		return { startDate, endDate: addDays(startDate, 6) };
	}

	const [year, month] = date.split("-").map(Number);
	// 0-based month where the cycle starts: this one, or the previous if its start day hasn't come yet.
	const startMonth = dayInMonth(year, month - 1, startDay) > date ? month - 2 : month - 1;
	const monthStart = dayInMonth(year, startMonth, startDay);
	const monthEnd = addDays(dayInMonth(year, startMonth + 1, startDay), -1);

	if (cadence === "monthly") return { startDate: monthStart, endDate: monthEnd };

	// Two halves: 15 days, then the rest of the month (13–16 days).
	const secondHalf = addDays(monthStart, 15);
	return date >= secondHalf
		? { startDate: secondHalf, endDate: monthEnd }
		: { startDate: monthStart, endDate: addDays(monthStart, 14) };
}

// From the 15th to the 30th there are 15 or 16 days.
const HALF_MONTH = 16;

/**
 * Where the open cycle ends once the payday changes: the day before the next new one, so its money
 * lasts until then. When that is more than half a month after its end, it ends where it was going to
 * and those days are the next cycle.
 */
export function getEndForPayday(endDate: string, day: number, today: string) {
	const beforePayday = getCycleRange("monthly", day, today).endDate;
	return daysBetween(endDate, beforePayday) > HALF_MONTH ? endDate : beforePayday;
}

/** First cycle after onboarding: from today to the day before the next payday. */
export function getFirstCycleRange(cadence: Cadence, startDay: CycleStartDay, today: string) {
	return { startDate: today, endDate: getCycleRange(cadence, startDay, today).endDate };
}
type Ctx = QueryCtx | MutationCtx;

const ZERO_CARRY = { needsCents: 0, wantsCents: 0 };

export function createFirstCycle(
	ctx: MutationCtx,
	userId: string,
	plan: Pick<Plan, "cadence" | "cycleStartDay">,
	split: Split,
	today: string,
) {
	const range = getFirstCycleRange(plan.cadence, plan.cycleStartDay, today);
	return ctx.db.insert("cycles", {
		userId,
		...range,
		split,
		envelopes: ZERO_AMOUNTS,
		carryIn: ZERO_CARRY,
	});
}

/** Latest cycle that started on or before `date`. It can be over if close hasn't run yet. */
function getCycleAt(ctx: Ctx, userId: string, date: string) {
	return ctx.db
		.query("cycles")
		.withIndex("by_user_start", (q) => q.eq("userId", userId).lte("startDate", date))
		.order("desc")
		.first();
}

function getCycleStarting(ctx: Ctx, userId: string, startDate: string) {
	return ctx.db
		.query("cycles")
		.withIndex("by_user_start", (q) => q.eq("userId", userId).eq("startDate", startDate))
		.unique();
}

async function requireCycleAt(ctx: Ctx, userId: string, date: string) {
	const cycle = await getCycleAt(ctx, userId, date);
	if (!cycle) throw new ConvexError("No encontramos tu ciclo.");
	return cycle;
}

export async function requireOpenCycle(ctx: Ctx, today = getLimaDate()) {
	const { _id: userId } = await requireUser(ctx);
	const cycle = await requireCycleAt(ctx, userId, today);
	if (cycle.closedAt !== undefined || cycle.endDate < today) {
		throw new ConvexError("No encontramos tu ciclo abierto.");
	}
	return { userId, cycle, today };
}

async function getOrCreateNextCycle(ctx: MutationCtx, cycle: Doc<"cycles">) {
	const startDate = addDays(cycle.endDate, 1);
	const existing = await getCycleStarting(ctx, cycle.userId, startDate);
	if (existing) return existing;

	const applied = (await getProfile(ctx, cycle.userId))?.plan;
	if (!applied) throw new ConvexError("No encontramos tu perfil.");
	const { endDate } = getCycleRange(applied.cadence, applied.cycleStartDay, startDate);
	const id = await ctx.db.insert("cycles", {
		userId: cycle.userId,
		startDate,
		endDate,
		split: cycle.split,
		envelopes: ZERO_AMOUNTS,
		carryIn: ZERO_CARRY,
	});
	const next = await ctx.db.get("cycles", id);
	if (!next) throw new Error("Cycle insert failed");
	return next;
}

async function moveEarlyIncomes(ctx: MutationCtx, fromId: Id<"cycles">, toId: Id<"cycles">) {
	const nextEarly = () =>
		ctx.db
			.query("transactions")
			.withIndex("by_forNextCycle_cycleId", (q) => q.eq("forNextCycle", true).eq("cycleId", fromId))
			.first();
	let moved = ZERO_AMOUNTS;
	for (let row = await nextEarly(); row?.kind === "income"; row = await nextEarly()) {
		moved = addAmounts(moved, row.allocation);
		await ctx.db.patch("transactions", row._id, {
			cycleId: toId,
			forNextCycle: undefined,
		});
	}
	return moved;
}

/** Ends the open cycle before the new payday. */
export async function setCyclePayday(
	ctx: MutationCtx,
	cycle: Doc<"cycles">,
	day: number,
	today: string,
) {
	const endDate = getEndForPayday(cycle.endDate, day, today);
	// An income that waited for the next cycle, now far away, is for this one.
	const early = isEarlyIncomeWindow("monthly", today, endDate)
		? ZERO_AMOUNTS
		: await moveEarlyIncomes(ctx, cycle._id, cycle._id);
	await ctx.db.patch("cycles", cycle._id, {
		endDate,
		envelopes: addAmounts(cycle.envelopes, early),
	});
}

/** Closes `cycle` and returns the next one. Idempotent if `closedAt` is already set. */
async function closeCycle(ctx: MutationCtx, cycle: Doc<"cycles">) {
	if (cycle.closedAt !== undefined) {
		const next = await getCycleStarting(ctx, cycle.userId, addDays(cycle.endDate, 1));
		if (!next) throw new ConvexError("No encontramos tu ciclo.");
		return next;
	}

	const next = await getOrCreateNextCycle(ctx, cycle);
	const carryIn = {
		needsCents: cycle.envelopes.needsCents,
		wantsCents: cycle.envelopes.wantsCents,
	};
	const savingsCents = cycle.envelopes.savingsCents;

	await ctx.db.patch("cycles", next._id, {
		carryIn,
		envelopes: addAmounts(
			{ ...carryIn, savingsCents: 0 },
			await moveEarlyIncomes(ctx, cycle._id, next._id),
		),
	});
	await ctx.db.patch("cycles", cycle._id, { closedAt: Date.now() });
	if (savingsCents > 0)
		await ctx.db.insert("transactions", {
			userId: cycle.userId,
			kind: "saving",
			cycleId: cycle._id,
			date: cycle.endDate,
			auto: true,
			amountCents: savingsCents,
		});
	const updated = await ctx.db.get("cycles", next._id);
	if (!updated) throw new Error("Missing cycle");
	return updated;
}
const MAX_ENSURE_OPENS = 120;

/** Create the next cycle(s) if the previous one already ended. Safe to call on every app open. */
async function ensureOpenCycle(ctx: MutationCtx, today: string, userId: string) {
	let cycle = await requireCycleAt(ctx, userId, today);
	for (let i = 0; cycle.endDate < today; i++) {
		if (i >= MAX_ENSURE_OPENS) {
			throw new ConvexError("No pudimos poner al día tus ciclos. Inténtalo otra vez.");
		}
		cycle = await closeCycle(ctx, cycle);
	}
	return cycle;
}

export async function requireWritableOpenCycle(ctx: MutationCtx, writes = 1) {
	const open = await requireOpenCycle(ctx);
	await limitWrites(ctx, open.userId, writes);
	return open;
}
export async function getDayBudget(ctx: QueryCtx, cycle: Doc<"cycles">, today: string) {
	// What was moved between them is given to one and taken from the other.
	const moved = cycle.movedCents ?? 0;
	let assigned = {
		needsCents: Math.max(0, cycle.carryIn.needsCents) - moved,
		wantsCents: Math.max(0, cycle.carryIn.wantsCents) + moved,
		savingsCents: 0,
	};
	let spentTodayCents = 0;
	const spent = { needsCents: 0, wantsCents: 0 };
	for await (const row of ctx.db
		.query("transactions")
		.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))) {
		if (row.kind === "income" && !row.forNextCycle) assigned = addAmounts(assigned, row.allocation);
		if (row.kind === "expense") {
			spent[row.envelope === "needs" ? "needsCents" : "wantsCents"] += row.amountCents;
			if (row.date === today) spentTodayCents += row.amountCents;
		}
	}
	const daysLeft = daysBetween(today, cycle.endDate) + 1;
	const freeCents = cycle.envelopes.needsCents + cycle.envelopes.wantsCents;
	const baseCents = Math.floor(Math.max(0, freeCents + spentTodayCents) / daysLeft);
	const leftCents = Math.max(0, baseCents - spentTodayCents);
	const overCents = Math.max(0, spentTodayCents - baseCents);
	const { envelopes, split, startDate, endDate } = cycle;
	return {
		...envelopes,
		assigned,
		spent,
		split,
		startDate,
		endDate,
		daysLeft,
		leftCents,
		overCents,
	};
}
export const ensureOpen = mutation({
	args: {},
	returns: v.object({
		cycleId: v.id("cycles"),
		startDate: v.string(),
		endDate: v.string(),
	}),
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		const cycle = await ensureOpenCycle(ctx, getLimaDate(), userId);
		return { cycleId: cycle._id, startDate: cycle.startDate, endDate: cycle.endDate };
	},
});

/** Whole percentages, as the apps show them: with decimals the sum is not exact. */
export function isSplit({ needs, wants, savings }: Split) {
	return (
		[needs, wants, savings].every((part) => Number.isInteger(part) && part >= 0) &&
		needs + wants + savings === 100
	);
}

/** `amountCents` under `split`, with `savingsCents` in Ahorro and the rest between the other two. */
function splitWithSavings(amountCents: number, split: Split, savingsCents: number) {
	const rest = amountCents - savingsCents;
	const wantsCents = Math.floor((rest * split.wants) / (split.needs + split.wants));
	return { needsCents: rest - wantsCents, wantsCents, savingsCents };
}

/**
 * Sobres: how the incomes are split. The ones of the open cycle are split again, also the one that
 * waits for the next cycle. What was spent, moved or set aside does not change.
 */
export const setSplit = mutation({
	args: { split },
	returns: v.null(),
	handler: async (ctx, { split: value }) => {
		const { cycle } = await requireWritableOpenCycle(ctx);
		if (!isSplit(value)) throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		let { envelopes } = cycle;
		const incomes = [];
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))) {
			if (row.kind !== "income") continue;
			const { allocation } = applyIncome(ZERO_AMOUNTS, row.amountCents, value, row.toSavings);
			if (!row.forNextCycle)
				envelopes = addAmounts(subtractAmounts(envelopes, row.allocation), allocation);
			incomes.push({ row, allocation });
		}
		for (const { row, allocation: share } of incomes) {
			// More was set aside than the new split gives Ahorro: that money stays there.
			const missingCents = row.forNextCycle ? 0 : Math.max(0, -envelopes.savingsCents);
			const extraCents = Math.min(missingCents, row.amountCents - share.savingsCents);
			const allocation =
				extraCents > 0
					? splitWithSavings(row.amountCents, value, share.savingsCents + extraCents)
					: share;
			envelopes = addAmounts(subtractAmounts(envelopes, share), allocation);
			await ctx.db.patch("transactions", row._id, { allocation });
		}
		await ctx.db.patch("cycles", cycle._id, { split: value, envelopes });
		return null;
	},
});

/**
 * Moves money between Necesidades and Gustos in the open cycle: the same cents leave one and reach
 * the other. «Deshacer» moves them back.
 */
export const move = mutation({
	args: { to: spendable, amountCents: v.number() },
	returns: v.null(),
	handler: async (ctx, { to, amountCents }) => {
		const { cycle } = await requireWritableOpenCycle(ctx);
		const { envelopes } = cycle;
		const fromCents = to === "wants" ? envelopes.needsCents : envelopes.wantsCents;
		if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > fromCents)
			throw new ConvexError("No alcanza para mover ese monto.");
		const toWants = to === "wants" ? amountCents : -amountCents;
		await ctx.db.patch("cycles", cycle._id, {
			envelopes: {
				...envelopes,
				needsCents: envelopes.needsCents - toWants,
				wantsCents: envelopes.wantsCents + toWants,
			},
			movedCents: (cycle.movedCents ?? 0) + toWants,
		});
		return null;
	},
});
