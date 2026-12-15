import { ConvexError } from "convex/values";
import { NEED_PLUS, type PlusHistory, type PlusStatus, toInterval } from "../../shared/billing";
import { displayName } from "../../shared/household";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";
import { limitWrites } from "../rateLimits";
import { getHousehold, getMemberIds, requireSpace, type SpaceKind } from "./spaces";

type Ctx = QueryCtx | MutationCtx;

// Paid states, by status alone: Polar's webhook moves the status when a period ends. past_due is
// the grace period while Polar retries the charge; canceled is the end (subscription.revoked).
const PAID_STATUSES = ["active", "trialing", "past_due"];

export async function hasPlus(ctx: Ctx | ActionCtx, userId: string) {
	return (await paidPolarSubscriptions(ctx, userId)).length > 0;
}

/** The Polar subscriptions that pay now, the one that runs the longest first (a plan change leaves two). */
async function paidPolarSubscriptions(ctx: Ctx | ActionCtx, userId: string) {
	const all = await ctx.runQuery(components.polar.lib.listAllUserSubscriptions, { userId });
	// Only to pick which one to show: who has Plus is decided by status.
	const periodEnd = (sub: { currentPeriodEnd: string | null }) =>
		sub.currentPeriodEnd === null ? Infinity : Date.parse(sub.currentPeriodEnd);
	return all
		.filter((sub) => PAID_STATUSES.includes(sub.status))
		.sort((a, b) => periodEnd(b) - periodEnd(a));
}

export async function requirePlus(ctx: Ctx, userId: string) {
	if (!(await hasPlus(ctx, userId))) throw new ConvexError(NEED_PLUS);
}

const READ_ONLY = "Solo lectura. Activa Plus para seguir anotando.";

/** In a household whoever pays decides: it has Plus while either of the two does. */
export async function householdHasPlus(ctx: Ctx, spaceId: Id<"spaces">) {
	for (const userId of await getMemberIds(ctx, spaceId)) {
		if (await hasPlus(ctx, userId)) return true;
	}
	return false;
}

// A checkout that was never completed or a first charge that failed: Polar never took any money.
const NEVER_CHARGED = ["incomplete", "incomplete_expired"];

/** Whether this person ever paid for Plus, even a lapsed one: a charged Polar subscription. */
export async function plusHistory(ctx: Ctx, userId: string): Promise<PlusHistory> {
	const all = await ctx.runQuery(components.polar.lib.listAllUserSubscriptions, { userId });
	return all.some((sub) => !NEVER_CHARGED.includes(sub.status)) ? "paid" : "none";
}

/**
 * Who pays: whoever has Plus now, the owner first when both do. When nobody has Plus,
 * whoever had it last, so the read-only strip can say whose Plus ended. Null when neither ever had one.
 */
export async function getPayerId(ctx: Ctx, space: Doc<"spaces">) {
	const members = await getMemberIds(ctx, space._id);
	const ownerFirst = [...members].sort(
		(a, b) => Number(b === space.ownerId) - Number(a === space.ownerId),
	);

	for (const userId of ownerFirst) if (await hasPlus(ctx, userId)) return userId;
	for (const userId of ownerFirst) if ((await plusHistory(ctx, userId)) !== "none") return userId;
	return null;
}

type PolarSubscription = Awaited<ReturnType<typeof paidPolarSubscriptions>>[number];

function polarStatus(sub: PolarSubscription): PlusStatus {
	const interval = toInterval(sub.recurringInterval);
	const periodEnd = sub.currentPeriodEnd === null ? null : Date.parse(sub.currentPeriodEnd);
	if (sub.status === "past_due") return { kind: "pastDue", interval };
	if (sub.cancelAtPeriodEnd) return { kind: "ending", interval, endsAt: periodEnd };
	return {
		kind: "paid",
		interval,
		// Only soles: a USD amount would be shown with an S/.
		amountCents: sub.currency === "pen" ? sub.amount : null,
		renewsAt: periodEnd,
	};
}

/**
 * What Tu plan says about this person: their own subscription, else the
 * household's Plus when the partner pays, else whether a subscription ended, else Gratis.
 */
export async function getPlusStatus(ctx: Ctx, userId: string): Promise<PlusStatus> {
	const [polar] = await paidPolarSubscriptions(ctx, userId);
	if (polar) return polarStatus(polar);

	const space = await getHousehold(ctx, userId);
	const payerId = space ? await getPayerId(ctx, space) : null;
	if (space && payerId && payerId !== userId && (await householdHasPlus(ctx, space._id))) {
		const payer = await authComponent.getAnyUserById(ctx, payerId);
		return {
			kind: "household",
			payerName: displayName(payer?.name ?? ""),
		};
	}

	if ((await plusHistory(ctx, userId)) === "paid") {
		return { kind: "lapsed", payerIsMe: !space || payerId === userId };
	}
	return { kind: "free" };
}

/** Personal is never read-only. A household without Plus can be read, closed and left, not written. */
export async function requireWritable(ctx: Ctx, space: Doc<"spaces">) {
	if (space.kind === "household" && !(await householdHasPlus(ctx, space._id))) {
		throw new ConvexError(READ_ONLY);
	}
}

export async function requireWritableSpace(ctx: MutationCtx, kind: SpaceKind) {
	const found = await requireSpace(ctx, kind);
	await limitWrites(ctx, found.userId);
	await requireWritable(ctx, found.space);
	return found;
}
