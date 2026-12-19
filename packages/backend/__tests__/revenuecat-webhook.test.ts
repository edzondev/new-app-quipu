import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { hasPlus } from "../convex/model/plus";
import { verifyAuthorization } from "../convex/model/revenueCat";
import { DAY, type Harness, harness, onboardUser, START, subscribe } from "./harness";

beforeEach(() => {
	vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

// The same as vitest.setup.ts.
const SECRET = "rc-test-secret";
const NOW = Date.parse(START);
const RENEWS = NOW + 365 * DAY;
const PLAY_URL = "https://play.google.com/store/account/subscriptions";

let sequence = 0;

/** A Test Store event for the yearly plan, like the sandbox sends: each with a new id and a later time. */
function rcEvent(type: string, userId: string, over: Record<string, unknown> = {}) {
	sequence += 1;
	return {
		id: `evt_${sequence}`,
		type,
		app_user_id: userId,
		original_app_user_id: userId,
		aliases: [userId],
		event_timestamp_ms: NOW + sequence,
		entitlement_ids: ["quipu_plus"],
		product_id: "yearly",
		period_type: "NORMAL",
		expiration_at_ms: RENEWS,
		environment: "SANDBOX",
		store: "TEST_STORE",
		currency: "USD",
		price: 9.99,
		...over,
	};
}

function deliver(t: Harness, event: object, authorization: string | null = `Bearer ${SECRET}`) {
	const headers: Record<string, string> = { "content-type": "application/json" };
	if (authorization !== null) headers.authorization = authorization;
	return t.fetch("/revenuecat/events", {
		method: "POST",
		headers,
		body: JSON.stringify({ api_version: "1.0", event }),
	});
}

async function buyer() {
	const t = harness();
	const person = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	const plus = () => t.run((ctx) => hasPlus(ctx, person.userId));
	const status = () => person.as.query(api.plus.status, {});
	return { t, person, plus, status };
}

test("the Authorization header must be exactly Bearer and the secret", async () => {
	expect(await verifyAuthorization(SECRET, `Bearer ${SECRET}`)).toBe(true);
	expect(await verifyAuthorization(SECRET, SECRET)).toBe(false);
	expect(await verifyAuthorization(SECRET, `bearer ${SECRET}`)).toBe(false);
	expect(await verifyAuthorization(SECRET, `Bearer ${SECRET} `)).toBe(false);
	expect(await verifyAuthorization(SECRET, null)).toBe(false);
	// A deployment without the secret accepts nothing, not even an empty Bearer.
	expect(await verifyAuthorization("", "Bearer ")).toBe(false);
});

test("without Authorization, or with another secret, it answers 401 and gives nothing", async () => {
	const { t, person, plus } = await buyer();
	const event = rcEvent("INITIAL_PURCHASE", person.userId);
	expect((await deliver(t, event, null)).status).toBe(401);
	expect((await deliver(t, event, "Bearer otro-secreto")).status).toBe(401);
	expect((await deliver(t, event, SECRET)).status).toBe(401);
	expect(await plus()).toBe(false);
	// The real delivery of the same event still counts.
	expect((await deliver(t, event)).status).toBe(200);
	expect(await plus()).toBe(true);
});

test("a purchase gives Plus paid with Google Play, with its plan and renewal", async () => {
	const { t, person, plus, status } = await buyer();
	expect(await status()).toBeNull();
	expect((await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId))).status).toBe(200);
	expect(await plus()).toBe(true);
	expect(await status()).toEqual({
		source: "play",
		manageUrl: PLAY_URL,
		interval: "year",
		renews: true,
		expiresAt: RENEWS,
	});
});

test("a renewal moves the end, and Plus lasts until it", async () => {
	const { t, person, plus, status } = await buyer();
	const month = NOW + 30 * DAY;
	await deliver(
		t,
		rcEvent("INITIAL_PURCHASE", person.userId, { product_id: "monthly", expiration_at_ms: month }),
	);
	await deliver(
		t,
		rcEvent("RENEWAL", person.userId, {
			product_id: "monthly",
			expiration_at_ms: month + 30 * DAY,
		}),
	);
	expect(await status()).toMatchObject({ interval: "month", expiresAt: month + 30 * DAY });

	vi.setSystemTime(month + DAY);
	expect(await plus()).toBe(true);
	// The renewal never came: once its end passes, Plus is gone even before EXPIRATION arrives.
	vi.setSystemTime(month + 30 * DAY);
	expect(await plus()).toBe(false);
});

test("a cancellation keeps Plus until the end of what was paid, and says it will not renew", async () => {
	const { t, person, plus, status } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId));
	await deliver(t, rcEvent("CANCELLATION", person.userId, { cancel_reason: "UNSUBSCRIBE" }));
	expect(await plus()).toBe(true);
	expect(await status()).toMatchObject({ renews: false, expiresAt: RENEWS });

	// Changing their mind before it ends.
	await deliver(t, rcEvent("UNCANCELLATION", person.userId));
	expect(await status()).toMatchObject({ renews: true });

	await deliver(t, rcEvent("CANCELLATION", person.userId, { cancel_reason: "UNSUBSCRIBE" }));
	vi.setSystemTime(RENEWS);
	expect(await plus()).toBe(false);
});

test("a refund and an expiration end Plus at once", async () => {
	const refunded = await buyer();
	await deliver(refunded.t, rcEvent("INITIAL_PURCHASE", refunded.person.userId));
	await deliver(
		refunded.t,
		rcEvent("CANCELLATION", refunded.person.userId, { cancel_reason: "CUSTOMER_SUPPORT" }),
	);
	vi.setSystemTime(NOW + DAY);
	expect(await refunded.plus()).toBe(false);

	const expired = await buyer();
	await deliver(expired.t, rcEvent("INITIAL_PURCHASE", expired.person.userId));
	await deliver(expired.t, rcEvent("EXPIRATION", expired.person.userId));
	vi.setSystemTime(NOW + DAY);
	expect(await expired.plus()).toBe(false);
	expect(await expired.status()).toBeNull();
});

test("a failed charge does not take Plus away", async () => {
	const { t, person, plus } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId));
	await deliver(t, rcEvent("BILLING_ISSUE", person.userId));
	expect(await plus()).toBe(true);
});

test("an older event that arrives later is skipped, a repeated one changes nothing", async () => {
	const { t, person, plus } = await buyer();
	const purchase = rcEvent("INITIAL_PURCHASE", person.userId);
	const expiration = rcEvent("EXPIRATION", person.userId);
	await deliver(t, expiration);
	await deliver(t, purchase);
	vi.setSystemTime(NOW + DAY);
	expect(await plus()).toBe(false);

	await deliver(t, expiration);
	expect(await plus()).toBe(false);
	expect(await t.run((ctx) => ctx.db.query("playSubscriptions").take(5))).toHaveLength(1);
});

test("TEST, other entitlements, unknown types, anonymous users and bad bodies answer 200 and change nothing", async () => {
	const { t, person, plus } = await buyer();
	const ignored = [
		rcEvent("TEST", person.userId),
		rcEvent("INITIAL_PURCHASE", person.userId, { entitlement_ids: ["otro"] }),
		rcEvent("INITIAL_PURCHASE", person.userId, { entitlement_ids: null }),
		rcEvent("SOMETHING_NEW", person.userId),
		rcEvent("INITIAL_PURCHASE", "$RCAnonymousID:abc"),
		rcEvent("INITIAL_PURCHASE", person.userId, { expiration_at_ms: null }),
	];
	for (const event of ignored) expect((await deliver(t, event)).status).toBe(200);
	const notJson = await t.fetch("/revenuecat/events", {
		method: "POST",
		headers: { authorization: `Bearer ${SECRET}` },
		body: "{",
	});
	expect(notJson.status).toBe(200);
	expect((await deliver(t, { id: "evt_x" })).status).toBe(200);
	expect(await plus()).toBe(false);
	expect(await t.run((ctx) => ctx.db.query("playSubscriptions").take(5))).toEqual([]);
});

test("a transfer moves Plus to the new account and takes it from the old one", async () => {
	const { t, person, plus } = await buyer();
	const luis = await onboardUser(t, "luis@correo.com", "Luis");
	await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId));
	await deliver(
		t,
		rcEvent("TRANSFER", "", {
			app_user_id: undefined,
			entitlement_ids: undefined,
			transferred_from: [person.userId],
			transferred_to: [luis.userId],
		}),
	);
	expect(await plus()).toBe(false);
	expect(await t.run((ctx) => hasPlus(ctx, luis.userId))).toBe(true);
	expect(await luis.as.query(api.plus.status, {})).toMatchObject({ source: "play", renews: true });
});

test("Plus paid with Polar shows first, and is managed in Quipu web", async () => {
	const { t, person, status } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId));
	await subscribe(t, person.userId);
	expect(await status()).toEqual({
		source: "polar",
		manageUrl: "http://localhost:3000/settings",
	});
});

test("each person sees only their own Plus", async () => {
	const { t, person, status } = await buyer();
	const luis = await onboardUser(t, "luis@correo.com", "Luis");
	await deliver(t, rcEvent("INITIAL_PURCHASE", luis.userId));
	expect(await status()).toBeNull();
	await expect(t.query(api.plus.status, {})).rejects.toThrow();
	expect(await t.run((ctx) => hasPlus(ctx, person.userId))).toBe(false);
});

test("deleting the account deletes its Play row", async () => {
	const { t, person } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", person.userId));
	await person.as.action(api.accountDeletion.deleteAccount, {});
	expect(await t.run((ctx) => ctx.db.query("playSubscriptions").take(5))).toEqual([]);
});
