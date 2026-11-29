import polarTest from "@convex-dev/polar/test";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import resendTest from "@convex-dev/resend/test";
import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import authSchema from "../convex/betterAuth/schema";
import {
	parsePlayProduct,
	parseRevenueCatEvent,
	playAmountCents,
} from "../convex/model/revenueCatEvents";
import { verifyAuthorization } from "../convex/model/revenueCatWebhook";
import schema from "../convex/schema";
import { DAY, onboardUser, START, subscribe } from "./couple";

const modules = import.meta.glob("../convex/**/*.ts");
const componentModules = import.meta.glob("../convex/betterAuth/**/*.ts");

function harness() {
	const t = convexTest(schema, modules);
	t.registerComponent("betterAuth", authSchema, componentModules);
	polarTest.register(t);
	resendTest.register(t);
	rateLimiterTest.register(t);
	return t;
}

type Harness = ReturnType<typeof harness>;
type Person = Awaited<ReturnType<typeof onboardUser>>;

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

// The same as vitest.setup.ts.
const SECRET = "rc-test-secret";
const RENEWS = Date.parse(START) + 365 * DAY;
const READ_ONLY = "Solo lectura. Activa Plus para seguir anotando.";

let sequence = 0;

/** A RevenueCat event for the annual plan, each one with a new id and a later time. */
function rcEvent(type: string, userId: string, over: Record<string, unknown> = {}) {
	sequence += 1;
	return {
		id: `evt_${sequence}`,
		type,
		app_user_id: userId,
		event_timestamp_ms: Date.parse(START) + sequence,
		entitlement_ids: ["quipu_plus"],
		product_id: "quipu_plus:anual",
		expiration_at_ms: RENEWS,
		price: 24.5,
		price_in_purchased_currency: 89.9,
		currency: "PEN",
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

async function buyer(t = harness()) {
	const user = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	return { t, user };
}

const hasPlus = async (person: Person) =>
	(await person.as.query(api.profiles.myProfile, {}))?.hasPlus;
const status = (person: Person) => person.as.query(api.billing.status, {});
const plusRows = (t: Harness) => t.run((ctx) => ctx.db.query("plusEntitlements").take(5));

// The body RevenueCat's sandbox sent for a real purchase: the entitlement is named as in the dashboard.
test("a sandbox INITIAL_PURCHASE of quipu_plus is read, not ignored", () => {
	const body = JSON.stringify({
		api_version: "1.0",
		event: {
			id: "FA30284E-409A-4B64-BB78-FCA7D927C5DD",
			type: "INITIAL_PURCHASE",
			app_user_id: "jh79ygn9621rkpxgqgr1427etx8jgxx2",
			entitlement_ids: ["quipu_plus"],
			environment: "SANDBOX",
			event_timestamp_ms: 1795917968988,
			expiration_at_ms: 1795918268805,
			price: 9.99,
			price_in_purchased_currency: 9.99,
			currency: "USD",
			product_id: "monthly",
			store: "TEST_STORE",
		},
	});
	expect(parseRevenueCatEvent(body)).toMatchObject({
		kind: "change",
		change: {
			eventId: "FA30284E-409A-4B64-BB78-FCA7D927C5DD",
			type: "INITIAL_PURCHASE",
			userIds: ["jh79ygn9621rkpxgqgr1427etx8jgxx2"],
			productId: "monthly",
		},
	});
});

test("without Authorization, or with another secret, it answers 401 and writes nothing", async () => {
	const { t, user } = await buyer();
	const event = rcEvent("INITIAL_PURCHASE", user.userId);
	expect((await deliver(t, event, null)).status).toBe(401);
	expect((await deliver(t, event, "Bearer otro-secreto")).status).toBe(401);
	expect((await deliver(t, event, SECRET)).status).toBe(401);
	expect(await hasPlus(user)).toBe(false);
	// Its id was not kept either: the real delivery of the same event still counts.
	expect((await deliver(t, event)).status).toBe(200);
	expect(await hasPlus(user)).toBe(true);
});

test("an INITIAL_PURCHASE gives Plus, paid with Play, with its plan and price", async () => {
	const { t, user } = await buyer();
	expect((await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId))).status).toBe(200);
	expect(await hasPlus(user)).toBe(true);
	expect(await status(user)).toEqual({
		kind: "paid",
		source: "play",
		sku: "quipu_plus",
		interval: "year",
		amountCents: 8990,
		renewsAt: RENEWS,
	});
});

test("an event delivered again does nothing: purchase, expiration, then the purchase again", async () => {
	const { t, user } = await buyer();
	const purchase = rcEvent("INITIAL_PURCHASE", user.userId);
	await deliver(t, purchase);
	// In the same millisecond: only the id tells the repeat apart.
	const at = { event_timestamp_ms: purchase.event_timestamp_ms };
	await deliver(t, rcEvent("EXPIRATION", user.userId, at));
	await deliver(t, purchase);
	expect(await hasPlus(user)).toBe(false);
});

test("an older event that arrives later is skipped", async () => {
	const { t, user } = await buyer();
	await deliver(t, rcEvent("EXPIRATION", user.userId, { event_timestamp_ms: 2000 }));
	await deliver(t, rcEvent("RENEWAL", user.userId, { event_timestamp_ms: 1000 }));
	expect(await hasPlus(user)).toBe(false);
});

test("after a Play EXPIRATION the person paid once: lapsed, not Gratis", async () => {
	const { t, user } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId));
	await deliver(t, rcEvent("EXPIRATION", user.userId));
	expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
		hasPlus: false,
		plusHistory: "paid",
	});
	expect(await status(user)).toEqual({ kind: "lapsed", payerIsMe: true });
});

/** Camila pays with Play and opens the household; Renzo has no subscription and joins. */
async function playCouple() {
	const { t, user: ana } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", ana.userId));
	const luis = await onboardUser(t, "renzo@correo.com", "Renzo Paz");
	const { code } = await ana.as.mutation(api.household.createHousehold, {});
	await luis.as.mutation(api.household.joinHousehold, { code });
	return { t, ana, luis };
}

const expense = { space: "household" as const, amountCents: 100, envelope: "needs" as const };

test("an EXPIRATION takes Plus away, and the household of its only payer turns read-only", async () => {
	const { t, ana, luis } = await playCouple();
	await luis.as.mutation(api.transactions.addExpense, expense);
	await deliver(t, rcEvent("EXPIRATION", ana.userId));
	expect(await hasPlus(ana)).toBe(false);
	await expect(luis.as.mutation(api.transactions.addExpense, expense)).rejects.toThrow(READ_ONLY);
});

test("CANCELLATION keeps Plus as ending, BILLING_ISSUE keeps it as pastDue, UNCANCELLATION pays again", async () => {
	const { t, user } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId));

	await deliver(t, rcEvent("CANCELLATION", user.userId, { price_in_purchased_currency: -89.9 }));
	expect(await hasPlus(user)).toBe(true);
	expect(await status(user)).toEqual({
		kind: "ending",
		source: "play",
		sku: "quipu_plus",
		interval: "year",
		endsAt: RENEWS,
	});

	await deliver(t, rcEvent("UNCANCELLATION", user.userId));
	await deliver(t, rcEvent("BILLING_ISSUE", user.userId));
	expect(await hasPlus(user)).toBe(true);
	expect(await status(user)).toEqual({
		kind: "pastDue",
		source: "play",
		sku: "quipu_plus",
		interval: "year",
	});

	await deliver(t, rcEvent("RENEWAL", user.userId));
	await deliver(t, rcEvent("CANCELLATION", user.userId));
	await deliver(t, rcEvent("UNCANCELLATION", user.userId));
	// The refund's negative price did not replace the amount charged.
	expect(await status(user)).toMatchObject({ kind: "paid", amountCents: 8990 });
});

test("a partner without a subscription has the Plus of the one who pays with Play", async () => {
	const { luis } = await playCouple();
	expect((await luis.as.query(api.household.get, {}))?.plus.active).toBe(true);
	await luis.as.mutation(api.transactions.addExpense, expense);
	expect(await status(luis)).toEqual({ kind: "household", payerName: "Camila" });
});

test("startCheckout is refused to someone paying with Play, before reaching Polar", async () => {
	const { t, user } = await buyer();
	await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId));
	await expect(
		user.as.action(api.billing.startCheckout, {
			interval: "month",
			currency: "pen",
			returnTo: "/settings",
		}),
	).rejects.toThrow("Ya tienes Plus con Google Play.");
});

test("with Polar and Play both paying, Polar is shown and its message is the one given", async () => {
	const { t, user } = await buyer();
	await subscribe(t, user.userId);
	await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId));
	expect(await status(user)).toMatchObject({ kind: "paid", source: "polar" });
	await expect(
		user.as.action(api.billing.startCheckout, {
			interval: "month",
			currency: "pen",
			returnTo: "/settings",
		}),
	).rejects.toThrow("Ya tienes Plus. Cambia de plan desde el portal.");
});

test("an anonymous RevenueCat user is answered 200, logged, and gets no row", async () => {
	const { t } = await buyer();
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	const event = rcEvent("INITIAL_PURCHASE", "$RCAnonymousID:abc");
	expect((await deliver(t, event)).status).toBe(200);
	expect(warn).toHaveBeenCalledWith(expect.stringContaining("$RCAnonymousID:abc"));
	expect(await plusRows(t)).toEqual([]);
});

test("a user that does not exist here is logged and gets no row", async () => {
	const { t, user } = await buyer();
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	// A real-looking id of someone else: the account was deleted.
	const gone = `${user.userId.slice(0, -1)}${user.userId.endsWith("a") ? "b" : "a"}`;
	expect((await deliver(t, rcEvent("INITIAL_PURCHASE", gone))).status).toBe(200);
	expect(warn).toHaveBeenCalled();
	expect(await plusRows(t)).toEqual([]);
});

test("a TEST event and one without the plus entitlement are answered 200 and change nothing", async () => {
	const { t, user } = await buyer();
	expect((await deliver(t, rcEvent("TEST", user.userId))).status).toBe(200);
	const other = rcEvent("INITIAL_PURCHASE", user.userId, { entitlement_ids: ["otra"] });
	expect((await deliver(t, other)).status).toBe(200);
	const none = rcEvent("INITIAL_PURCHASE", user.userId, { entitlement_ids: null });
	expect((await deliver(t, none)).status).toBe(200);
	expect(await plusRows(t)).toEqual([]);
	expect(await hasPlus(user)).toBe(false);
});

test("a body that cannot be read is logged and answered 200", async () => {
	const { t } = await buyer();
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	const res = await t.fetch("/revenuecat/events", {
		method: "POST",
		headers: { authorization: `Bearer ${SECRET}` },
		body: "not json",
	});
	expect(res.status).toBe(200);
	expect(error).toHaveBeenCalled();
});

test("Polar and Play are separate: a Play EXPIRATION leaves a running Polar Plus", async () => {
	const { t, user } = await buyer();
	await subscribe(t, user.userId);
	await deliver(t, rcEvent("INITIAL_PURCHASE", user.userId));
	await deliver(t, rcEvent("EXPIRATION", user.userId));
	expect(await hasPlus(user)).toBe(true);
	expect(await status(user)).toMatchObject({ kind: "paid", source: "polar" });
});

test("a TRANSFER takes Plus from who it leaves and does not give it to who it goes to", async () => {
	const { t, user: ana } = await buyer();
	const luis = await onboardUser(t, "renzo@correo.com", "Renzo Paz");
	await deliver(t, rcEvent("INITIAL_PURCHASE", ana.userId));
	await deliver(
		t,
		rcEvent("TRANSFER", ana.userId, {
			app_user_id: null,
			entitlement_ids: null,
			transferred_from: [ana.userId],
			transferred_to: [luis.userId],
		}),
	);
	expect(await hasPlus(ana)).toBe(false);
	expect(await hasPlus(luis)).toBe(false);
});

test("the Authorization header must be exactly Bearer and the secret", async () => {
	expect(await verifyAuthorization(SECRET, `Bearer ${SECRET}`)).toBe(true);
	expect(await verifyAuthorization(SECRET, `bearer ${SECRET}`)).toBe(false);
	expect(await verifyAuthorization(SECRET, `Bearer ${SECRET} `)).toBe(false);
	expect(await verifyAuthorization(SECRET, `Bearer ${SECRET.slice(0, -1)}`)).toBe(false);
	expect(await verifyAuthorization(SECRET, null)).toBe(false);
	expect(await verifyAuthorization("", "Bearer ")).toBe(false);
});

test("a Play product gives its sku and the interval of its base plan; an unknown base plan, none", () => {
	expect(parsePlayProduct("quipu_plus:anual")).toEqual({ sku: "quipu_plus", interval: "year" });
	expect(parsePlayProduct("quipu_plus:mensual")).toEqual({ sku: "quipu_plus", interval: "month" });
	expect(parsePlayProduct("quipu_plus:semanal")).toEqual({ sku: "quipu_plus", interval: null });
	expect(parsePlayProduct("quipu_plus")).toEqual({ sku: "quipu_plus", interval: null });
	expect(parsePlayProduct("quipu_plus:constructor")).toEqual({ sku: "quipu_plus", interval: null });
});

test("the amount is the charge in soles, in céntimos, only for a purchase or a renewal above 0", () => {
	expect(playAmountCents("INITIAL_PURCHASE", "PEN", 89.9)).toBe(8990);
	expect(playAmountCents("RENEWAL", "PEN", 12.9)).toBe(1290);
	expect(playAmountCents("RENEWAL", "PEN", 0.01)).toBe(1);
	expect(playAmountCents("RENEWAL", "PEN", 1234.56)).toBe(123_456);
	expect(playAmountCents("RENEWAL", "USD", 24.5)).toBeNull();
	expect(playAmountCents("RENEWAL", null, 89.9)).toBeNull();
	expect(playAmountCents("INITIAL_PURCHASE", "PEN", 0)).toBeNull();
	expect(playAmountCents("CANCELLATION", "PEN", -89.9)).toBeNull();
	expect(playAmountCents("EXPIRATION", "PEN", 89.9)).toBeNull();
	expect(playAmountCents("RENEWAL", "PEN", null)).toBeNull();
});
