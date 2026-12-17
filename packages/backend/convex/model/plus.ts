import { components } from "../_generated/api";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
type Ctx = QueryCtx | MutationCtx;

// Paid states, by status alone: Polar's webhook moves the status when a period ends. past_due is
// the grace period while Polar retries the charge; canceled is the end (subscription.revoked).
const PAID_STATUSES = ["active", "trialing", "past_due"];

export async function hasPlus(ctx: Ctx | ActionCtx, userId: string) {
	const all = await ctx.runQuery(components.polar.lib.listAllUserSubscriptions, { userId });
	return all.some((row) => PAID_STATUSES.includes(row.status));
}
