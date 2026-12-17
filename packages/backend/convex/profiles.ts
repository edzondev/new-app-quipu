import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import { applyIncome, ZERO_AMOUNTS } from "../shared/budget";
import { getLimaDate } from "../shared/dates";
import { nameSchema } from "../shared/name";
import { isValidPlan, isValidSplit } from "../shared/plan";
import { components } from "./_generated/api";
import { type MutationCtx, mutation, type QueryCtx, query } from "./_generated/server";
import { createFirstCycle } from "./model/cycles";
import { BAD_INPUT, parseInput } from "./model/input";
import { authComponent } from "./auth";
import { plan, split } from "./schema";

export function requireUser(ctx: QueryCtx) {
	return authComponent.getAuthUser(ctx);
}
function checkAccess(ctx: QueryCtx) {
	return authComponent.safeGetAuthUser(ctx);
}
export function getProfile(ctx: QueryCtx, userId: string) {
	return ctx.db
		.query("profiles")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.unique();
}

export const myProfile = query({
	args: {},
	returns: v.union(
		v.null(),
		v.object({
			name: v.string(),
			plan: v.union(plan, v.null()),
		}),
	),
	handler: async (ctx) => {
		const user = await checkAccess(ctx);
		if (!user) return null;
		const profile = await getProfile(ctx, user._id);
		return {
			name: user.name,
			plan: profile?.plan ?? null,
		};
	},
});

export async function requireProfile(ctx: MutationCtx) {
	const user = await requireUser(ctx);
	const profile = await getProfile(ctx, user._id);
	// Signing in again does not rerun Better Auth's user creation trigger.
	const profileId = profile?._id ?? (await ctx.db.insert("profiles", { userId: user._id }));
	return { user, profileId, plan: profile?.plan };
}

/** The name lives in Better Auth's user, not in the profile. */
function saveUserName(ctx: MutationCtx, userId: string, name: string) {
	return ctx.runMutation(components.betterAuth.adapter.updateOne, {
		input: { model: "user", where: [{ field: "_id", value: userId }], update: { name } },
	});
}

export const completeOnboarding = mutation({
	args: {
		name: v.string(),
		...plan.fields,
		todayCents: v.number(),
		split,
	},
	returns: v.null(),
	handler: async (ctx, { name, split: splitValue, todayCents, ...planValue }) => {
		const { user, profileId, plan: currentPlan } = await requireProfile(ctx);

		const cleanName = parseInput(nameSchema, name);
		parseInput(z.int().check(z.nonnegative()), todayCents);
		if (!isValidPlan(planValue) || !isValidSplit(splitValue)) throw new ConvexError(BAD_INPUT);

		if (currentPlan) return null;

		// Same mutation as the plan, so a plan never exists without a name.
		await saveUserName(ctx, user._id, cleanName);
		const today = getLimaDate();
		await ctx.db.patch("profiles", profileId, { plan: planValue });
		const cycleId = await createFirstCycle(ctx, user._id, planValue, splitValue, today);
		if (todayCents > 0) {
			const { envelopes, allocation } = applyIncome(ZERO_AMOUNTS, todayCents, splitValue);
			await ctx.db.patch("cycles", cycleId, { envelopes });
			await ctx.db.insert("transactions", {
				kind: "income",
				cycleId,
				userId: user._id,
				amountCents: todayCents,
				date: today,
				allocation,
			});
		}
		return null;
	},
});
