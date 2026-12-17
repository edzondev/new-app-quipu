import { ConvexError, v, type Infer } from "convex/values";
import type { plan, split, amounts } from "./schema";
import { mutation, type QueryCtx, type MutationCtx } from "./_generated/server";
import { getLimaDate } from "../shared/format";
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

// Floor wants and savings; Needs absorbs the leftover so the three always sum to incomeCents.
export function splitIncome(incomeCents: number, split: Split): EnvelopeAmounts {
	const share = (percent: number) => Math.floor((incomeCents * percent) / 100);
	const wantsCents = share(split.wants);
	const savingsCents = share(split.savings);
	return { needsCents: incomeCents - wantsCents - savingsCents, wantsCents, savingsCents };
}

function addAmounts(base: EnvelopeAmounts, delta: EnvelopeAmounts): EnvelopeAmounts {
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

const DAY_MS = 24 * 60 * 60 * 1000;
function toUtc(date: string): number {
	return Date.parse(`${date}T00:00:00Z`);
}

function fromUtc(ms: number): string {
	return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
	return fromUtc(toUtc(date) + days * DAY_MS);
}

function daysBetween(from: string, to: string): number {
	return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

const EARLY_INCOME_DAYS: Record<Cadence, number> = { monthly: 3, biweekly: 2, weekly: 1 };

/** The last days of a cycle (3 monthly, 2 biweekly, 1 weekly), today included. */
export function isEarlyIncomeWindow(cadence: Cadence, today: string, endDate: string): boolean {
	return daysBetween(today, endDate) < EARLY_INCOME_DAYS[cadence];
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

// Shorter than half a period, a stretch left by a changed start day joins the period that follows.
const MIN_CYCLE_DAYS: Record<Cadence, number> = { monthly: 15, biweekly: 7, weekly: 4 };

/** The cycle that begins on `startDate` under this plan. */
export function getNextCycleRange(cadence: Cadence, startDay: CycleStartDay, startDate: string) {
	const { endDate } = getCycleRange(cadence, startDay, startDate);
	if (daysBetween(startDate, endDate) + 1 >= MIN_CYCLE_DAYS[cadence]) return { startDate, endDate };
	return { startDate, endDate: getCycleRange(cadence, startDay, addDays(endDate, 1)).endDate };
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
	const { endDate } = getNextCycleRange(applied.cadence, applied.cycleStartDay, startDate);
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

export async function requireWritableOpenCycle(ctx: MutationCtx) {
	const open = await requireOpenCycle(ctx);
	await limitWrites(ctx, open.userId);
	return open;
}
export async function getDayBudget(ctx: QueryCtx, cycle: Doc<"cycles">, today: string) {
	let assigned = {
		needsCents: Math.max(0, cycle.carryIn.needsCents),
		wantsCents: Math.max(0, cycle.carryIn.wantsCents),
		savingsCents: 0,
	};
	let spentTodayCents = 0;
	for await (const row of ctx.db
		.query("transactions")
		.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))) {
		if (row.kind === "income" && !row.forNextCycle) assigned = addAmounts(assigned, row.allocation);
		if (row.kind === "expense" && row.date === today) spentTodayCents += row.amountCents;
	}
	const daysLeft = daysBetween(today, cycle.endDate) + 1;
	const freeCents = cycle.envelopes.needsCents + cycle.envelopes.wantsCents;
	const baseCents = Math.floor(Math.max(0, freeCents + spentTodayCents) / daysLeft);
	const leftCents = Math.max(0, baseCents - spentTodayCents);
	return { ...cycle.envelopes, assigned, daysLeft, leftCents };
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
