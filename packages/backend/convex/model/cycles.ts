import { ConvexError } from "convex/values";
import { addAmounts, ZERO_AMOUNTS } from "../../shared/budget";
import { addDays, getFirstCycleRange, getLimaDate, getNextCycleRange } from "../../shared/dates";
import type { Plan, Split } from "../../shared/plan";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { getProfile, requireUser } from "../profiles";

import { limitWrites } from "../rateLimits";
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
export function getCycleAt(ctx: Ctx, userId: string, date: string) {
	return ctx.db
		.query("cycles")
		.withIndex("by_user_start", (q) => q.eq("userId", userId).lte("startDate", date))
		.order("desc")
		.first();
}

export function getCycleStarting(ctx: Ctx, userId: string, startDate: string) {
	return ctx.db
		.query("cycles")
		.withIndex("by_user_start", (q) => q.eq("userId", userId).eq("startDate", startDate))
		.unique();
}

export async function requireCycleAt(ctx: Ctx, userId: string, date: string) {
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

export async function getOrCreateNextCycle(ctx: MutationCtx, cycle: Doc<"cycles">) {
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
export async function closeCycle(ctx: MutationCtx, cycle: Doc<"cycles">) {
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
export async function ensureOpenCycle(ctx: MutationCtx, today: string, userId: string) {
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
