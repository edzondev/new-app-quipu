import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import { getLimaDate } from "../shared/format";
import { MAX_AMOUNT_CENTS, OVER_MAX_AMOUNT } from "../shared/messages";
import { TERMS_VERSION } from "../shared/terms";
import {
	applyIncome,
	createFirstCycle,
	isSplit,
	requireWritableOpenCycle,
	setCyclePayday,
	ZERO_AMOUNTS,
} from "./cycles";
import { components } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
	type ActionCtx,
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import { authComponent } from "./auth";
import { plan, split } from "./schema";

export function requireUser(ctx: QueryCtx | ActionCtx) {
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

function hasAcceptedTerms(profile: Doc<"profiles"> | null) {
	return profile?.terms?.version === TERMS_VERSION;
}

/**
 * Nothing about the person's money before they accept. The apps ask first, in «Antes de seguir», so
 * only an app from before that screen gets this answer.
 */
export function requireTerms(accepted: boolean) {
	if (!accepted) throw new ConvexError("Actualiza Quipu para continuar.");
}

export const myProfile = query({
	args: {},
	returns: v.union(
		v.null(),
		v.object({
			/** The id RevenueCat knows the person by, so a Google Play purchase is theirs. */
			id: v.string(),
			name: v.string(),
			email: v.string(),
			plan: v.union(plan, v.null()),
			/** False until they accept the version in force: «Antes de seguir» goes first. */
			termsAccepted: v.boolean(),
		}),
	),
	handler: async (ctx) => {
		const user = await checkAccess(ctx);
		if (!user) return null;
		const profile = await getProfile(ctx, user._id);
		return {
			id: user._id,
			name: user.name,
			email: user.email,
			plan: profile?.plan ?? null,
			termsAccepted: hasAcceptedTerms(profile),
		};
	},
});

async function requireProfile(ctx: MutationCtx) {
	const user = await requireUser(ctx);
	const profile = await getProfile(ctx, user._id);
	// Signing in again does not rerun Better Auth's user creation trigger.
	const profileId = profile?._id ?? (await ctx.db.insert("profiles", { userId: user._id }));
	return { user, profile, profileId };
}

/** «Antes de seguir»: keeps which version the person accepted and when they first did. */
export const acceptTerms = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { profile, profileId } = await requireProfile(ctx);
		if (hasAcceptedTerms(profile)) return null;
		await ctx.db.patch("profiles", profileId, {
			terms: { version: TERMS_VERSION, acceptedAt: Date.now() },
		});
		return null;
	},
});

/** The name lives in Better Auth's user, not in the profile. */
function saveUserName(ctx: MutationCtx, userId: string, name: string) {
	return ctx.runMutation(components.betterAuth.adapter.updateOne, {
		input: { model: "user", where: [{ field: "_id", value: userId }], update: { name } },
	});
}

const monthDay = z.int().check(z.minimum(1), z.maximum(31));

export const completeOnboarding = mutation({
	args: {
		name: v.string(),
		...plan.fields,
		todayCents: v.number(),
		split,
	},
	returns: v.null(),
	handler: async (ctx, { name, split: splitValue, todayCents, ...planValue }) => {
		const { user, profile, profileId } = await requireProfile(ctx);
		requireTerms(hasAcceptedTerms(profile));

		const cleanName = z.string().check(z.trim(), z.minLength(1), z.maxLength(40)).safeParse(name);
		const day =
			planValue.cadence === "weekly"
				? z.int().check(z.minimum(0), z.maximum(6))
				: z.union([z.literal("last"), monthDay]);
		if (
			!cleanName.success ||
			!day.safeParse(planValue.cycleStartDay).success ||
			!z.optional(z.int().check(z.positive())).safeParse(planValue.incomeCents).success ||
			!z.int().check(z.nonnegative()).safeParse(todayCents).success ||
			!isSplit(splitValue)
		)
			throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		// The same limit as a movement: over it, the first income could not be corrected later.
		if (Math.max(planValue.incomeCents ?? 0, todayCents) > MAX_AMOUNT_CENTS)
			throw new ConvexError(OVER_MAX_AMOUNT);

		if (profile?.plan) return null;

		// Same mutation as the plan, so a plan never exists without a name.
		await saveUserName(ctx, user._id, cleanName.data);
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

/**
 * Ciclo de cobro: the day of the month the person is paid. The open cycle ends the day before, and
 * the next one starts on it.
 */
export const setPayday = mutation({
	args: { day: v.number() },
	returns: v.null(),
	handler: async (ctx, { day }) => {
		const { userId, cycle, today } = await requireWritableOpenCycle(ctx);
		const profile = await getProfile(ctx, userId);
		// «Cada mes» is what the screen says: a weekly or biweekly plan keeps its own day.
		if (!monthDay.safeParse(day).success || profile?.plan?.cadence !== "monthly")
			throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		await ctx.db.patch("profiles", profile._id, { plan: { ...profile.plan, cycleStartDay: day } });
		await setCyclePayday(ctx, cycle, day, today);
		return null;
	},
});
