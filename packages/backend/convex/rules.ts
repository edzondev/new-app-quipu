import { ConvexError, type Infer, v } from "convex/values";
import * as z from "zod/mini";
import { RULES_LIMIT } from "../shared/messages";
import { ruleKey } from "../shared/rules";
import { internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import { hasPlus } from "./model/plus";
import { requireUser } from "./profiles";
import { limitWrites } from "./rateLimits";
import { spendable } from "./schema";
import { NOTE_MAX } from "./transactions";

/** Quipu Gratis keeps this many; Plus, all of them. */
export const FREE_RULES = 2;

const BAD_INPUT = "Revisa los datos e inténtalo otra vez.";
const text = z.string().check(z.trim(), z.maxLength(NOTE_MAX, BAD_INPUT));

export const rule = v.object({
	id: v.id("rules"),
	match: v.string(),
	key: v.string(),
	note: v.union(v.string(), v.null()),
	envelope: spendable,
});
export type Rule = Infer<typeof rule>;

async function listRules(ctx: QueryCtx, userId: string): Promise<Rule[]> {
	const rules = [];
	for await (const { _id, match, key, note, envelope } of ctx.db
		.query("rules")
		.withIndex("by_userId_key", (q) => q.eq("userId", userId)))
		rules.push({ id: _id, match, key, note: note ?? null, envelope });
	return rules;
}

export const list = query({
	args: {},
	returns: v.array(rule),
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		return await listRules(ctx, userId);
	},
});

/** For the interpreter, which runs in an action. */
export const forUser = internalQuery({
	args: { userId: v.string() },
	returns: v.array(rule),
	handler: (ctx, { userId }) => listRules(ctx, userId),
});

/**
 * Saves a rule the person confirmed. Saying the same `match` again changes that rule, and it does
 * not count as another one.
 */
export const add = mutation({
	args: { match: v.string(), note: v.union(v.string(), v.null()), envelope: spendable },
	returns: v.id("rules"),
	handler: async (ctx, args) => {
		const { _id: userId } = await requireUser(ctx);
		await limitWrites(ctx, userId);
		const match = text.safeParse(args.match);
		const note = text.safeParse(args.note ?? "");
		const key = match.success ? ruleKey(match.data) : "";
		if (!match.success || !note.success || !key) throw new ConvexError(BAD_INPUT);
		const fields = {
			match: match.data,
			key,
			note: note.data || undefined,
			envelope: args.envelope,
		};
		const same = await ctx.db
			.query("rules")
			.withIndex("by_userId_key", (q) => q.eq("userId", userId).eq("key", key))
			.unique();
		if (same) {
			await ctx.db.patch("rules", same._id, fields);
			return same._id;
		}
		const kept = await ctx.db
			.query("rules")
			.withIndex("by_userId_key", (q) => q.eq("userId", userId))
			.take(FREE_RULES);
		if (kept.length >= FREE_RULES && !(await hasPlus(ctx, userId)))
			throw new ConvexError(RULES_LIMIT);
		return await ctx.db.insert("rules", { userId, ...fields });
	},
});

export const remove = mutation({
	args: { id: v.id("rules") },
	returns: v.null(),
	handler: async (ctx, { id }) => {
		const { _id: userId } = await requireUser(ctx);
		await limitWrites(ctx, userId);
		const row = await ctx.db.get("rules", id);
		if (row?.userId !== userId) throw new ConvexError("No encontramos esta regla.");
		await ctx.db.delete("rules", id);
		return null;
	},
});
