import { requireUser } from "./profiles";
import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import { centsSchema } from "../shared/budget";
import { nameSchema } from "../shared/name";
import { monthSchema } from "../shared/dates";
import { limitWrites } from "./rateLimits";
import type { Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";
import { parseInput } from "./model/input";

const NOT_FOUND = "No encontramos este dato.";

const goalFieldsSchema = z.object({
	name: nameSchema,
	targetCents: centsSchema,
	targetMonth: z.optional(monthSchema),
});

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
			.withIndex("by_userId_kind", (q) => q.eq("userId", userId).eq("kind", "saving"))) {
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
		await ctx.db.insert("goals", { userId, ...parseInput(goalFieldsSchema, args) });
		return null;
	},
});
export const update = mutation({
	args: { id: v.id("goals"), ...fields },
	returns: v.null(),
	handler: async (ctx, { id, ...args }) => {
		await requireWriter(ctx, id);
		await ctx.db.patch("goals", id, {
			...parseInput(goalFieldsSchema, args),
			targetMonth: args.targetMonth,
		});
		return null;
	},
});
export const remove = mutation({
	args: { id: v.id("goals") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		await requireWriter(ctx, id);
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_goalId", (q) => q.eq("goalId", id)))
			await ctx.db.patch("transactions", row._id, { goalId: undefined });
		await ctx.db.delete("goals", id);
		return null;
	},
});
