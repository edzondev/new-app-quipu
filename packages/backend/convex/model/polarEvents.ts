import type { Subscription } from "@convex-dev/polar";
import { z } from "zod";

const PRODUCT_EVENTS = new Set(["product.created", "product.updated"]);

type PolarEvent =
	| { kind: "subscription"; subscription: Subscription; userId: string | null }
	| { kind: "product" }
	| { kind: "ignored" }
	| { kind: "unreadable"; reason: string };

const text = z.string();
const maybeText = z.string().nullable();
const record = z.record(z.string(), z.unknown());

/** A subscription as Polar sends it (API 2026-10, also 2026-04): only what the component stores. */
const polarSubscription = z.object({
	id: text,
	customer_id: text,
	created_at: text,
	modified_at: maybeText,
	product_id: text,
	checkout_id: maybeText,
	amount: z.number(),
	currency: text,
	recurring_interval: text,
	recurring_interval_count: z.number(),
	status: text,
	current_period_start: text,
	current_period_end: maybeText,
	cancel_at_period_end: z.boolean(),
	customer_cancellation_reason: maybeText,
	customer_cancellation_comment: maybeText,
	started_at: maybeText,
	ended_at: maybeText,
	canceled_at: maybeText,
	ends_at: maybeText,
	trial_start: maybeText,
	trial_end: maybeText,
	discount_id: maybeText,
	seats: z.number().nullish(),
	metadata: record,
	custom_field_data: record.optional(),
	customer: z.object({ id: text, external_id: maybeText, metadata: record }),
});

type PolarSubscription = z.infer<typeof polarSubscription>;

/** What the component stores: its own webhook mapping (convertToDatabaseSubscription), not exported. */
function toComponentSubscription(sub: PolarSubscription, modifiedAt: string | null): Subscription {
	return {
		id: sub.id,
		customerId: sub.customer_id,
		createdAt: sub.created_at,
		// In sortableTime form: the component orders events by comparing this text.
		modifiedAt,
		productId: sub.product_id,
		checkoutId: sub.checkout_id,
		amount: sub.amount,
		currency: sub.currency,
		recurringInterval: sub.recurring_interval,
		status: sub.status,
		currentPeriodStart: sub.current_period_start,
		currentPeriodEnd: sub.current_period_end,
		cancelAtPeriodEnd: sub.cancel_at_period_end,
		customerCancellationReason: sub.customer_cancellation_reason,
		customerCancellationComment: sub.customer_cancellation_comment,
		startedAt: sub.started_at,
		endedAt: sub.ended_at,
		metadata: sub.metadata,
		discountId: sub.discount_id,
		canceledAt: sub.canceled_at,
		endsAt: sub.ends_at,
		recurringIntervalCount: sub.recurring_interval_count,
		trialStart: sub.trial_start,
		trialEnd: sub.trial_end,
		seats: sub.seats ?? null,
		customFieldData: sub.custom_field_data,
	};
}

const POLAR_TIME =
	/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|([+-])(\d{2}):?(\d{2}))$/i;

/**
 * One text form for an instant, so comparing two texts orders them in time: UTC with six
 * fraction digits ("2026-10-30T00:00:00.123400Z"). It keeps the microseconds that tell two
 * close events apart; only the whole seconds go through Date, to apply the offset.
 * Null when the text is not an ISO date-time.
 */
function sortableTime(text: string): string | null {
	const match = POLAR_TIME.exec(text);
	if (!match) return null;
	const [, year, month, day, hour, minute, second, fraction = "", zone, sign, offH, offM] = match;
	const offsetMinutes =
		zone.toUpperCase() === "Z" ? 0 : (sign === "-" ? -1 : 1) * (Number(offH) * 60 + Number(offM));
	const wholeMs = Date.UTC(+year, +month - 1, +day, +hour, +minute - offsetMinutes, +second);
	if (Number.isNaN(wholeMs)) return null;
	const whole = new Date(wholeMs).toISOString().slice(0, 19);
	return `${whole}.${fraction.padEnd(6, "0").slice(0, 6)}Z`;
}

/** True when `stored` is later than `incoming`: that event is stale and must not be written. */
export function isOlderThanStored(incoming: string | null, stored: string | null) {
	const sortable = (text: string | null) => (text === null ? "" : (sortableTime(text) ?? ""));
	return sortable(stored) > sortable(incoming);
}

const envelope = z.object({ type: z.string(), data: z.unknown() });

const issuePaths = (error: { issues: readonly { path: readonly PropertyKey[] }[] }) =>
	error.issues.map((issue) => issue.path.map(String).join(".")).join(", ");

/** Never throws: a body that cannot be read comes back as "unreadable" with the fields to blame. */
export function parseEvent(body: string): PolarEvent {
	let json: unknown;
	try {
		json = JSON.parse(body);
	} catch {
		return { kind: "unreadable", reason: "the body is not JSON" };
	}
	const parsed = envelope.safeParse(json);
	if (!parsed.success)
		return { kind: "unreadable", reason: `envelope: ${issuePaths(parsed.error)}` };
	const { type, data } = parsed.data;
	if (PRODUCT_EVENTS.has(type)) return { kind: "product" };
	// Every subscription.* event (paused, resumed, cycled and migrated too) carries the subscription.
	if (!type.startsWith("subscription.")) return { kind: "ignored" };

	const subscription = polarSubscription.safeParse(data);
	if (!subscription.success) {
		return { kind: "unreadable", reason: `${type}: ${issuePaths(subscription.error)}` };
	}
	const modifiedText = subscription.data.modified_at;
	const modifiedAt = modifiedText === null ? null : sortableTime(modifiedText);
	if (modifiedText !== null && modifiedAt === null) {
		return { kind: "unreadable", reason: `${type}: modified_at` };
	}

	// Our user, as the old checkout stamped it on the Polar customer: external_id, or metadata.userId.
	// Both there and different: linking either could hand one person's subscription to the other.
	const { id: customerId, external_id: externalId, metadata } = subscription.data.customer;
	const fromMetadata = typeof metadata.userId === "string" ? metadata.userId : null;
	if (externalId && fromMetadata && externalId !== fromMetadata) {
		return {
			kind: "unreadable",
			reason: `${type}: customer ${customerId} has an externalId and a metadata.userId that differ`,
		};
	}
	return {
		kind: "subscription",
		subscription: toComponentSubscription(subscription.data, modifiedAt),
		userId: externalId ?? fromMetadata,
	};
}
