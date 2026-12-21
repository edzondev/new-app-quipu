import { type Infer, v } from "convex/values";
import { components } from "../_generated/api";
import { env, type MutationCtx, type QueryCtx } from "../_generated/server";
import { authComponent, isReviewerEmail, reviewerEmail } from "../auth";
type Ctx = QueryCtx | MutationCtx;

// Paid states, by status alone: Polar's webhook moves the status when a period ends. past_due is
// the grace period while Polar retries the charge; canceled is the end (subscription.revoked).
const PAID_STATUSES = ["active", "trialing", "past_due"];

// Where Google Play lists the person's subscriptions, to change or cancel them.
const PLAY_SUBSCRIPTIONS_URL = "https://play.google.com/store/account/subscriptions";

// Play names a plan `<subscriptionId>:<basePlanId>`; the Test Store, by its own id. Add the
// base plans here when they exist in Play Console: an unknown one shows no interval.
const PLAY_INTERVALS = new Map<string, "month" | "year">([
	["monthly", "month"],
	["yearly", "year"],
]);

export const plusStatus = v.union(
	v.object({ source: v.literal("polar"), manageUrl: v.string() }),
	v.object({
		source: v.literal("play"),
		manageUrl: v.string(),
		interval: v.union(v.literal("month"), v.literal("year"), v.null()),
		renews: v.boolean(),
		expiresAt: v.number(),
	}),
	v.null(),
);

export function getPlayRow(ctx: Ctx, userId: string) {
	return ctx.db
		.query("playSubscriptions")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.unique();
}

async function hasPolarPlus(ctx: Ctx, userId: string) {
	const all = await ctx.runQuery(components.polar.lib.listAllUserSubscriptions, { userId });
	return all.some((row) => PAID_STATUSES.includes(row.status));
}

async function isReviewer(ctx: Ctx, userId: string) {
	if (!reviewerEmail()) return false; // no user read while the review account is off
	const user = await authComponent.getAnyUserById(ctx, userId);
	return user !== null && isReviewerEmail(user.email);
}

/** Who paid for Plus and where to manage it: Polar first when both pay. Null without Plus. */
export async function getPlusStatus(ctx: Ctx, userId: string): Promise<Infer<typeof plusStatus>> {
	// Google Play's review account has Plus without paying: it shows as an active web plan.
	if ((await hasPolarPlus(ctx, userId)) || (await isReviewer(ctx, userId))) {
		return { source: "polar", manageUrl: `${env.SITE_URL}/settings` };
	}
	const play = await getPlayRow(ctx, userId);
	if (!play || play.expiresAt <= Date.now()) return null;
	return {
		source: "play",
		manageUrl: PLAY_SUBSCRIPTIONS_URL,
		interval: PLAY_INTERVALS.get(play.productId.split(":").at(-1) ?? "") ?? null,
		renews: play.renews,
		expiresAt: play.expiresAt,
	};
}

/** Plus paid with Polar (web) or with Google Play (the Android app). */
export async function hasPlus(ctx: Ctx, userId: string) {
	return (await getPlusStatus(ctx, userId)) !== null;
}
