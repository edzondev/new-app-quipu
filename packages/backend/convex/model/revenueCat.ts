import * as z from "zod/mini";

/** The RevenueCat entitlement that is Quipu Plus, as named in its dashboard. */
const PLUS_ENTITLEMENT = "quipu_plus";
// RevenueCat's id for someone who never logged in: no one of ours to give Plus to.
const ANONYMOUS = "$RCAnonymousID:";

async function sha256(text: string) {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/**
 * RevenueCat sends the Authorization header set in its dashboard: it must be exactly
 * `Bearer <secret>`. Convex has no timingSafeEqual, so both sides are hashed to the same length
 * and every byte is compared, with no early exit.
 */
export async function verifyAuthorization(secret: string, header: string | null) {
	if (!secret || header === null) return false;
	const [given, expected] = await Promise.all([sha256(header), sha256(`Bearer ${secret}`)]);
	let diff = 0;
	for (let i = 0; i < expected.length; i++) diff |= (given[i] ?? 0) ^ (expected[i] ?? 0);
	return diff === 0;
}

/** What one person's Play row becomes. */
export type PlayRow = {
	userId: string;
	productId: string;
	expiresAt: number;
	renews: boolean;
	eventAt: number;
};

export type RevenueCatEvent =
	| { kind: "row"; row: PlayRow }
	| { kind: "transfer"; from: string[]; to: string[]; eventAt: number }
	| { kind: "ignored"; reason: string };

// Unknown keys are dropped and unknown types ignored: RevenueCat adds both without notice.
const body = z.object({
	event: z.object({
		id: z.string(),
		type: z.string(),
		app_user_id: z.nullish(z.string()),
		event_timestamp_ms: z.number(),
		entitlement_ids: z.nullish(z.array(z.string())),
		product_id: z.nullish(z.string()),
		expiration_at_ms: z.nullish(z.number()),
		cancel_reason: z.nullish(z.string()),
		transferred_from: z.nullish(z.array(z.string())),
		transferred_to: z.nullish(z.array(z.string())),
	}),
});

// The plan still bills: Plus runs to expiration_at_ms, which a failed charge moves to the grace end.
const RENEWING = new Set([
	"INITIAL_PURCHASE",
	"RENEWAL",
	"UNCANCELLATION",
	"PRODUCT_CHANGE",
	"SUBSCRIPTION_EXTENDED",
	"BILLING_ISSUE",
]);

const known = (ids: string[]) => ids.filter((id) => !id.startsWith(ANONYMOUS));

/** Never throws: what cannot be used comes back as "ignored", and the webhook still answers 200. */
export function parseRevenueCatEvent(text: string): RevenueCatEvent {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { kind: "ignored", reason: "the body is not JSON" };
	}
	const parsed = body.safeParse(json);
	if (!parsed.success) return { kind: "ignored", reason: "the body is not an event" };
	const event = parsed.data.event;
	const at = event.event_timestamp_ms;
	const tag = `${event.type} ${event.id}`;

	// A transfer moves every purchase of the store account, so it names no entitlement.
	if (event.type === "TRANSFER") {
		return {
			kind: "transfer",
			from: known(event.transferred_from ?? []),
			to: known(event.transferred_to ?? []),
			eventAt: at,
		};
	}
	const cancelled = event.type === "CANCELLATION";
	const expired = event.type === "EXPIRATION";
	if (!RENEWING.has(event.type) && !cancelled && !expired) {
		return { kind: "ignored", reason: `${tag}: not about a subscription` };
	}
	if (!event.entitlement_ids?.includes(PLUS_ENTITLEMENT)) {
		return { kind: "ignored", reason: `${tag}: not Quipu Plus` };
	}
	const [userId] = known(event.app_user_id ? [event.app_user_id] : []);
	if (!userId) return { kind: "ignored", reason: `${tag}: no signed-in user` };
	const expiration = event.expiration_at_ms;
	if (expiration == null) return { kind: "ignored", reason: `${tag}: no expiration` };

	// An expiration ends Plus now, and so does a refund (support cancels it): never later than the event.
	const endsNow = expired || (cancelled && event.cancel_reason === "CUSTOMER_SUPPORT");
	return {
		kind: "row",
		row: {
			userId,
			productId: event.product_id ?? "",
			expiresAt: endsNow ? Math.min(expiration, at) : expiration,
			renews: RENEWING.has(event.type),
			eventAt: at,
		},
	};
}
