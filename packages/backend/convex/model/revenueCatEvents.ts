import { type Infer, v } from "convex/values";
import { z } from "zod";
import { type Interval, solesToCents } from "../../shared/billing";
import { issuePaths } from "./polarEvents";

/** The RevenueCat entitlement that is Quipu Plus, as named in the RevenueCat dashboard. */
const PLUS_ENTITLEMENT = "quipu_plus";

/**
 * Play base plans and the interval each one bills. EXAMPLE ids: replace them with the real base
 * plans from Play Console before production. An unknown one shows no interval.
 */
const PLAY_BASE_PLANS = new Map<string, Interval>([
	["anual", "year"],
	["mensual", "month"],
]);

/** RevenueCat names a Play subscription `<subscriptionId>:<basePlanId>`. The sku is the first part. */
export function parsePlayProduct(productId: string) {
	const [sku, basePlan] = productId.split(":");
	return { sku: sku ?? productId, interval: PLAY_BASE_PLANS.get(basePlan ?? "") ?? null };
}

const PRICED = new Set(["INITIAL_PURCHASE", "RENEWAL"]);

/**
 * What was charged, in céntimos: only a purchase or renewal in soles with a price above 0.
 * `price` is always in dollars; the charge in the buyer's currency is `price_in_purchased_currency`.
 */
export function playAmountCents(type: string, currency: string | null, price: number | null) {
	if (!PRICED.has(type) || price === null || !(price > 0)) return null;
	return solesToCents(currency, price);
}

const changeType = v.union(
	v.literal("INITIAL_PURCHASE"),
	v.literal("RENEWAL"),
	v.literal("UNCANCELLATION"),
	v.literal("PRODUCT_CHANGE"),
	v.literal("CANCELLATION"),
	v.literal("BILLING_ISSUE"),
	v.literal("EXPIRATION"),
	v.literal("TRANSFER"),
);
type ChangeType = Infer<typeof changeType>;
const CHANGE_TYPES = new Set<string>(changeType.members.map((member) => member.value));
const isChangeType = (type: string): type is ChangeType => CHANGE_TYPES.has(type);

/**
 * What applyRevenueCatEvent writes. `userIds` is the app_user_id, or for a TRANSFER the
 * users the purchase leaves. `at` orders the events of one person.
 */
export const playChangeValidator = v.object({
	eventId: v.string(),
	type: changeType,
	userIds: v.array(v.string()),
	at: v.number(),
	productId: v.union(v.string(), v.null()),
	periodEndsAt: v.union(v.number(), v.null()),
	amountCents: v.union(v.number(), v.null()),
});
export type PlayChange = Infer<typeof playChangeValidator>;

export type RevenueCatEvent =
	| { kind: "change"; change: PlayChange; transferredTo: string[] }
	| { kind: "test"; eventId: string }
	| { kind: "ignored"; eventId: string; type: string }
	| { kind: "unreadable"; reason: string };

const body = z.object({
	event: z.object({
		id: z.string().min(1),
		type: z.string(),
		app_user_id: z.string().nullish(),
		event_timestamp_ms: z.number(),
		entitlement_ids: z.array(z.string()).nullish(),
		product_id: z.string().nullish(),
		expiration_at_ms: z.number().nullish(),
		price_in_purchased_currency: z.number().nullish(),
		currency: z.string().nullish(),
		transferred_from: z.array(z.string()).nullish(),
		transferred_to: z.array(z.string()).nullish(),
	}),
});

/** Never throws, like parseEvent for Polar: what cannot be read comes back as "unreadable". */
export function parseRevenueCatEvent(text: string): RevenueCatEvent {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { kind: "unreadable", reason: "the body is not JSON" };
	}
	const parsed = body.safeParse(json);
	if (!parsed.success) return { kind: "unreadable", reason: issuePaths(parsed.error) };
	const event = parsed.data.event;
	if (event.type === "TEST") return { kind: "test", eventId: event.id };
	const { type } = event;
	if (!isChangeType(type)) return { kind: "ignored", eventId: event.id, type };

	// A TRANSFER moves every purchase of the store account, so it is not tied to one entitlement.
	if (type !== "TRANSFER" && !event.entitlement_ids?.includes(PLUS_ENTITLEMENT)) {
		return { kind: "ignored", eventId: event.id, type };
	}
	const userIds =
		type === "TRANSFER"
			? (event.transferred_from ?? [])
			: event.app_user_id
				? [event.app_user_id]
				: [];
	if (userIds.length === 0) return { kind: "unreadable", reason: `${type}: no user` };

	return {
		kind: "change",
		change: {
			eventId: event.id,
			type,
			userIds,
			at: event.event_timestamp_ms,
			productId: event.product_id ?? null,
			periodEndsAt: event.expiration_at_ms ?? null,
			amountCents: playAmountCents(
				type,
				event.currency ?? null,
				event.price_in_purchased_currency ?? null,
			),
		},
		transferredTo: event.transferred_to ?? [],
	};
}
