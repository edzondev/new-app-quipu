import { requireUser } from "./profiles";
import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import { limitWrites } from "./rateLimits";
import { addAmounts, requireOpenCycle, requireWritableOpenCycle, ZERO_AMOUNTS } from "./cycles";
import { deleteEmbedding, refreshEmbedding } from "./embeddings";
import { amountSchema, insertSaving, savingOverAhorro } from "./transactions";
import { MAX_AMOUNT_CENTS, OVER_MAX_AMOUNT } from "../shared/messages";
import type { Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";

const NOT_FOUND = "No encontramos este dato.";

const goalFieldsSchema = z.object({
	name: z.string().check(z.trim(), z.minLength(1), z.maxLength(40)),
	targetCents: z.int().check(z.positive()),
	targetMonth: z.optional(z.string().check(z.regex(/^\d{4}-(0[1-9]|1[0-2])$/))),
});

/** The goal as it is saved. */
function checkGoal(goal: { name: string; targetCents: number; targetMonth?: string }) {
	if (goal.targetCents > MAX_AMOUNT_CENTS) throw new ConvexError(OVER_MAX_AMOUNT);
	const result = goalFieldsSchema.safeParse(goal);
	if (!result.success) throw new ConvexError("Revisa los datos e inténtalo otra vez.");
	return result.data;
}

async function requireWriter(ctx: MutationCtx, id?: Id<"goals">) {
	const { _id: userId } = await requireUser(ctx);
	await limitWrites(ctx, userId);
	if (id && (await ctx.db.get("goals", id))?.userId !== userId) throw new ConvexError(NOT_FOUND);
	return userId;
}
export const list = query({
	args: {},
	returns: v.object({
		freeCents: v.number(),
		goals: v.array(
			v.object({
				id: v.id("goals"),
				name: v.string(),
				targetCents: v.number(),
				targetMonth: v.union(v.string(), v.null()),
				savedCents: v.number(),
			}),
		),
	}),
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		const totals = new Map<Id<"goals"> | undefined, number>();
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_userId_kind_date", (q) => q.eq("userId", userId).eq("kind", "saving"))) {
			if (row.kind === "saving")
				totals.set(row.goalId, (totals.get(row.goalId) ?? 0) + row.amountCents);
		}
		const goals = [];
		for await (const goal of ctx.db
			.query("goals")
			.withIndex("by_userId", (q) => q.eq("userId", userId))) {
			goals.push({
				id: goal._id,
				name: goal.name,
				targetMonth: goal.targetMonth ?? null,
				targetCents: goal.targetCents,
				savedCents: totals.get(goal._id) ?? 0,
			});
		}
		return { freeCents: totals.get(undefined) ?? 0, goals };
	},
});
const fields = { name: v.string(), targetCents: v.number(), targetMonth: v.optional(v.string()) };
export const add = mutation({
	args: fields,
	returns: v.null(),
	handler: async (ctx, args) => {
		const userId = await requireWriter(ctx);
		await ctx.db.insert("goals", { userId, ...checkGoal(args) });
		return null;
	},
});
export const update = mutation({
	args: { id: v.id("goals"), ...fields },
	returns: v.null(),
	handler: async (ctx, { id, ...args }) => {
		await requireWriter(ctx, id);
		await ctx.db.patch("goals", id, { ...checkGoal(args), targetMonth: args.targetMonth });
		return null;
	},
});
/**
 * Deletes a goal. Its money becomes savings without a goal or, with `to: "wants"`, goes back to this
 * cycle's Gustos to be spent.
 */
export const remove = mutation({
	args: { id: v.id("goals"), to: v.optional(v.union(v.literal("savings"), v.literal("wants"))) },
	returns: v.null(),
	handler: async (ctx, { id, to }) => {
		await requireWriter(ctx, id);
		let movedCents = 0;
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_goalId", (q) => q.eq("goalId", id))) {
			if (to !== "wants") {
				await ctx.db.patch("transactions", row._id, { goalId: undefined });
				continue;
			}
			movedCents += row.amountCents;
			await ctx.db.delete("transactions", row._id);
			await deleteEmbedding(ctx, row._id);
		}
		if (movedCents > 0) {
			const { cycle } = await requireOpenCycle(ctx);
			const moved = { ...ZERO_AMOUNTS, wantsCents: movedCents };
			await ctx.db.patch("cycles", cycle._id, {
				envelopes: addAmounts(cycle.envelopes, moved),
				// Like what carries over from another cycle: part of what Gustos had to spend.
				carryIn: { ...cycle.carryIn, wantsCents: cycle.carryIn.wantsCents + movedCents },
			});
		}
		await ctx.db.delete("goals", id);
		return null;
	},
});

/**
 * Tops up a goal from Ahorro general: this cycle's envelope first, and then what was saved without a
 * goal, the oldest first.
 */
export const fund = mutation({
	args: { id: v.id("goals"), amountCents: v.number() },
	returns: v.null(),
	handler: async (ctx, { id, amountCents }) => {
		const open = await requireWritableOpenCycle(ctx);
		if ((await ctx.db.get("goals", id))?.userId !== open.userId) throw new ConvexError(NOT_FOUND);
		if (!amountSchema.safeParse(amountCents).success)
			throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		const fromCycle = Math.min(amountCents, open.cycle.envelopes.savingsCents);
		let missingCents = amountCents - fromCycle;
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_userId_kind_date", (q) => q.eq("userId", open.userId).eq("kind", "saving"))) {
			if (missingCents === 0) break;
			if (row.kind !== "saving" || row.goalId) continue;
			if (row.amountCents <= missingCents) {
				await ctx.db.patch("transactions", row._id, { goalId: id });
				missingCents -= row.amountCents;
				continue;
			}
			// Only a part is needed: it becomes its own saving, on the same day.
			const { _id, _creationTime, ...saving } = row;
			await ctx.db.patch("transactions", _id, { amountCents: row.amountCents - missingCents });
			const part = { ...saving, amountCents: missingCents, goalId: id };
			await refreshEmbedding(ctx, await ctx.db.insert("transactions", part), part.note);
			missingCents = 0;
		}
		// Throwing undoes what was already moved.
		if (missingCents > 0) throw new ConvexError(savingOverAhorro(amountCents - missingCents));
		if (fromCycle > 0) await insertSaving(ctx, open, { amountCents: fromCycle, goalId: id });
		return null;
	},
});
