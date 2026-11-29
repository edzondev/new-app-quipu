import { ConvexError } from "convex/values";
import {
	NEED_PLUS,
	type PlusHistory,
	type PlusSource,
	type PlusStatus,
	toInterval,
} from "../../shared/billing";
import { displayName } from "../../shared/household";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";
import { limitWrites } from "../rateLimits";
import { type PlayChange, parsePlayProduct } from "./revenueCatEvents";
import { getHousehold, getMemberIds, requireSpace, type SpaceKind } from "./spaces";

type Ctx = QueryCtx | MutationCtx;

// Paid states, by status alone: Polar's webhook moves the status when a period ends. past_due is
// the grace period while Polar retries the charge; canceled is the end (subscription.revoked).
const PAID_STATUSES = ["active", "trialing", "past_due"];

function getEntitlement(ctx: Ctx, userId: string, source: PlusSource) {
	return ctx.db
		.query("plusEntitlements")
		.withIndex("by_userId_source", (q) => q.eq("userId", userId).eq("source", source))
		.unique();
}

/** All of this person's Plus rows: one per source at most. */
export function entitlementRows(ctx: Ctx, userId: string) {
	return ctx.db
		.query("plusEntitlements")
		.withIndex("by_userId_source", (q) => q.eq("userId", userId))
		.take(2);
}

/** The rows that give this person Plus now. */
export async function activeEntitlements(ctx: Ctx, userId: string) {
	return (await entitlementRows(ctx, userId)).filter((row) => row.active);
}

/** Plus = an active row from either source. The webhooks keep the rows; nothing here reads a date. */
export async function hasPlus(ctx: Ctx, userId: string) {
	return (await activeEntitlements(ctx, userId)).length > 0;
}

/** The Polar subscriptions that pay now, the one that runs the longest first (a plan change leaves two). */
async function paidPolarSubscriptions(ctx: Ctx, userId: string) {
	const all = await ctx.runQuery(components.polar.lib.listAllUserSubscriptions, { userId });
	// Only to pick which one to show: who has Plus is decided by status.
	const periodEnd = (sub: { currentPeriodEnd: string | null }) =>
		sub.currentPeriodEnd === null ? Infinity : Date.parse(sub.currentPeriodEnd);
	return all
		.filter((sub) => PAID_STATUSES.includes(sub.status))
		.sort((a, b) => periodEnd(b) - periodEnd(a));
}

/** Writes the Polar row from the subscriptions the component holds. Leaves it alone when nothing changed. */
export async function syncPolarEntitlement(ctx: MutationCtx, userId: string) {
	const paid = await paidPolarSubscriptions(ctx, userId);
	const active = paid.length > 0;
	const billingIssue = paid.some((sub) => sub.status === "past_due");
	const row = await getEntitlement(ctx, userId, "polar");
	if (row) {
		if (row.active !== active || row.billingIssue !== billingIssue) {
			await ctx.db.patch("plusEntitlements", row._id, { active, billingIssue });
		}
		return;
	}
	// Nothing to write for someone who never paid with Polar.
	if (!active) return;
	// The detail of a Polar plan (interval, amount, renewal) stays in the component, and so does
	// the order of its events: lastEventAt only orders RevenueCat's.
	await ctx.db.insert("plusEntitlements", {
		userId,
		source: "polar",
		active,
		willRenew: true,
		billingIssue,
		productId: null,
		periodEndsAt: null,
		interval: null,
		amountCents: null,
		lastEventAt: 0,
	});
}

// RevenueCat's id for someone who never logged in: no one of ours to give Plus to.
const ANONYMOUS = "$RCAnonymousID:";

/** Applies one RevenueCat event to the Play rows of the people it names. */
export async function applyPlayChange(ctx: MutationCtx, change: PlayChange) {
	for (const userId of change.userIds) {
		if (userId.startsWith(ANONYMOUS) || !(await authComponent.getAnyUserById(ctx, userId))) {
			console.warn(`RevenueCat ${change.eventId}: ${change.type} for unknown user ${userId}`);
			continue;
		}
		const row = await getEntitlement(ctx, userId, "play");
		if (row && change.at < row.lastEventAt) continue;

		const product = change.productId ? parsePlayProduct(change.productId) : null;
		const fields = {
			...playEffect(change.type, row),
			productId: change.productId ?? row?.productId ?? null,
			interval: product ? product.interval : (row?.interval ?? null),
			amountCents: change.amountCents ?? row?.amountCents ?? null,
			periodEndsAt: change.periodEndsAt ?? row?.periodEndsAt ?? null,
			lastEventAt: change.at,
		};
		if (row) await ctx.db.patch("plusEntitlements", row._id, fields);
		else await ctx.db.insert("plusEntitlements", { userId, source: "play", ...fields });
	}
}

/**
 * What each event says about the subscription. A cancellation or a failed charge keeps Plus until
 * EXPIRATION; with no row yet (it came before the purchase) they still mean a live subscription.
 */
function playEffect(type: PlayChange["type"], row: Doc<"plusEntitlements"> | null) {
	const current = {
		active: row?.active ?? true,
		willRenew: row?.willRenew ?? true,
		billingIssue: row?.billingIssue ?? false,
	};
	switch (type) {
		case "INITIAL_PURCHASE":
		case "RENEWAL":
		case "UNCANCELLATION":
		case "PRODUCT_CHANGE":
			return { active: true, willRenew: true, billingIssue: false };
		case "CANCELLATION":
			return { ...current, willRenew: false };
		case "BILLING_ISSUE":
			return { ...current, billingIssue: true };
		case "EXPIRATION":
		case "TRANSFER":
			return { ...current, active: false };
	}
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

/** Whether this person ever paid for Plus, even a lapsed one: a charged Polar subscription or any Play row. */
export async function plusHistory(ctx: Ctx, userId: string): Promise<PlusHistory> {
	if (await getEntitlement(ctx, userId, "play")) return "paid";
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
	const paidWith = { source: "polar", sku: null } as const;
	const interval = toInterval(sub.recurringInterval);
	const periodEnd = sub.currentPeriodEnd === null ? null : Date.parse(sub.currentPeriodEnd);
	if (sub.status === "past_due") return { kind: "pastDue", ...paidWith, interval };
	if (sub.cancelAtPeriodEnd) return { kind: "ending", ...paidWith, interval, endsAt: periodEnd };
	return {
		kind: "paid",
		...paidWith,
		interval,
		// Only soles: a USD amount would be shown with an S/.
		amountCents: sub.currency === "pen" ? sub.amount : null,
		renewsAt: periodEnd,
	};
}

function playStatus(row: Doc<"plusEntitlements">): PlusStatus {
	const paidWith = {
		source: "play",
		sku: row.productId ? parsePlayProduct(row.productId).sku : null,
	} as const;
	const { interval, periodEndsAt } = row;
	if (row.billingIssue) return { kind: "pastDue", ...paidWith, interval };
	if (!row.willRenew) return { kind: "ending", ...paidWith, interval, endsAt: periodEndsAt };
	return {
		kind: "paid",
		...paidWith,
		interval,
		amountCents: row.amountCents,
		renewsAt: periodEndsAt,
	};
}

/**
 * What Tu plan says about this person: their own subscription (Polar first when both pay), else the
 * household's Plus when the partner pays, else whether a subscription ended, else Gratis.
 */
export async function getPlusStatus(ctx: Ctx, userId: string): Promise<PlusStatus> {
	const rows = await activeEntitlements(ctx, userId);
	const [polar] = rows.some((row) => row.source === "polar")
		? await paidPolarSubscriptions(ctx, userId)
		: [];
	if (polar) return polarStatus(polar);
	const play = rows.find((row) => row.source === "play");
	if (play) return playStatus(play);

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
