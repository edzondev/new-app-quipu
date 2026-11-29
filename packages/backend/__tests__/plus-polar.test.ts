import { afterEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { NEED_PLUS } from "../shared/billing";
import {
	addProduct,
	DAY,
	harness,
	joinedCouple,
	lapse,
	onboardUser,
	START,
	subscribe,
} from "./couple";

afterEach(() => {
	vi.useRealTimers();
});

const NOW = Date.parse(START);
const past = new Date(NOW - DAY).toISOString();
const future = new Date(NOW + 10 * DAY).toISOString();
const READ_ONLY = "Solo lectura. Activa Plus para seguir anotando.";

async function singleUser() {
	const t = harness();
	const user = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	return { t, user };
}

async function hasPlus(user: Awaited<ReturnType<typeof onboardUser>>) {
	return (await user.as.query(api.profiles.myProfile, {}))?.hasPlus;
}

test("someone with no subscription has no Plus, even with trial and gift dates left in the profile", async () => {
	const { t, user } = await singleUser();
	await t.run(async (ctx) => {
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", user.userId))
			.unique();
		if (!profile) throw new Error("missing profile");
		await ctx.db.patch("profiles", profile._id, {
			trialEndsAt: NOW + 10 * DAY,
			giftEndsAt: NOW + 90 * DAY,
		});
	});
	expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
		hasPlus: false,
		plusHistory: "none",
	});
	expect(await user.as.query(api.billing.status, {})).toEqual({ kind: "free" });
});

// By status alone: Polar's webhook moves it when a period ends, so no date is read.
const states: [string, Parameters<typeof subscribe>[2], boolean][] = [
	["active", { status: "active" }, true],
	["trialing", { status: "trialing" }, true],
	["past_due, the grace period", { status: "past_due" }, true],
	["active but set to cancel at period end", { cancelAtPeriodEnd: true }, true],
	["active with its period end already behind", { currentPeriodEnd: past }, true],
	[
		"canceled with the paid period still running",
		{ status: "canceled", currentPeriodEnd: future },
		false,
	],
	["canceled and the paid period closed", { status: "canceled", currentPeriodEnd: past }, false],
	[
		"revoked: ended, though its paid period was still open",
		{ status: "canceled", endedAt: past, currentPeriodEnd: future },
		false,
	],
	["unpaid", { status: "unpaid" }, false],
	["incomplete", { status: "incomplete" }, false],
	["incomplete_expired", { status: "incomplete_expired" }, false],
	["paused", { status: "paused" }, false],
];

test.each(states)("a subscription %s -> Plus %s", async (_name, over, plus) => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId, over);
	expect(await hasPlus(user)).toBe(plus);
});

test("a subscription keeps Plus past its end date until the webhook revokes it", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId, { endedAt: future });
	vi.setSystemTime(NOW + 11 * DAY);
	expect(await hasPlus(user)).toBe(true);
	await lapse(t, user.userId);
	expect(await hasPlus(user)).toBe(false);
});

test("someone else's subscription gives no Plus", async () => {
	const { t, user } = await singleUser();
	const other = await onboardUser(t, "renzo@correo.com", "Renzo Paz");
	await subscribe(t, other.userId);
	expect(await hasPlus(user)).toBe(false);
});

test("a new person is on Gratis and cannot open a household", async () => {
	const { user } = await singleUser();
	expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
		hasPlus: false,
		plusHistory: "none",
	});
	await expect(user.as.mutation(api.household.createHousehold, {})).rejects.toThrow(NEED_PLUS);
});

test("someone who paid keeps the paid history after the subscription ended", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId);
	expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
		hasPlus: true,
		plusHistory: "paid",
	});
	vi.setSystemTime(NOW + 31 * DAY);
	await subscribe(t, user.userId, {
		status: "canceled",
		currentPeriodEnd: new Date(NOW + 30 * DAY).toISOString(),
	});
	expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
		hasPlus: false,
		plusHistory: "paid",
	});
});

test.each(["incomplete", "incomplete_expired"] as const)(
	"a %s subscription was never charged: no Plus and no paid history",
	async (status) => {
		const { t, user } = await singleUser();
		await subscribe(t, user.userId, { status });
		expect(await user.as.query(api.profiles.myProfile, {})).toMatchObject({
			hasPlus: false,
			plusHistory: "none",
		});
	},
);

test("billing.offer is empty until products are synced", async () => {
	const { user } = await singleUser();
	expect(await user.as.query(api.billing.offer, {})).toEqual([]);
});

test("billing.offer lists only current prices, and no product without any", async () => {
	const { t, user } = await singleUser();
	await addProduct(t, "prod_month", "month", [
		{ currency: "pen", amount: 1490 },
		{ currency: "usd", amount: 499, archived: true },
	]);
	await addProduct(t, "prod_year", "year", [{ currency: "pen", amount: 11990 }]);
	await addProduct(t, "prod_empty", "month", []);
	await addProduct(t, "prod_once", null, [{ currency: "pen", amount: 500 }]);
	const offers = await user.as.query(api.billing.offer, {});
	expect(offers.toSorted((a, b) => a.productId.localeCompare(b.productId))).toEqual([
		{
			productId: "prod_month",
			interval: "month",
			prices: [{ currency: "pen", amountCents: 1490 }],
		},
		{ productId: "prod_year", interval: "year", prices: [{ currency: "pen", amountCents: 11990 }] },
	]);
});

test("billing.startCheckout says the price is pending when there is none in that currency", async () => {
	const { t, user } = await singleUser();
	await addProduct(t, "prod_month", "month", [
		{ currency: "pen", amount: 1490 },
		{ currency: "usd", amount: 499, archived: true },
	]);
	const pending = "Precio por confirmar";
	await expect(
		user.as.action(api.billing.startCheckout, {
			interval: "month",
			currency: "usd",
			returnTo: "/settings",
		}),
	).rejects.toThrow(pending);
	await expect(
		user.as.action(api.billing.startCheckout, {
			interval: "year",
			currency: "pen",
			returnTo: "/settings",
		}),
	).rejects.toThrow(pending);
});

test("billing.openPortal needs a Polar customer", async () => {
	const { user } = await singleUser();
	await expect(user.as.action(api.billing.openPortal, { returnTo: "/settings" })).rejects.toThrow(
		"Aún no tienes una suscripción",
	);
});

test("with a monthly set to cancel and an annual running, the annual is the subscription shown", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId, {
		id: "sub_monthly",
		cancelAtPeriodEnd: true,
		currentPeriodEnd: future,
	});
	await subscribe(t, user.userId, {
		id: "sub_annual",
		recurringInterval: "year",
		amount: 11990,
		currentPeriodEnd: new Date(NOW + 300 * DAY).toISOString(),
	});
	expect(await hasPlus(user)).toBe(true);
	expect(await user.as.query(api.billing.status, {})).toMatchObject({
		kind: "paid",
		interval: "year",
	});
});

test("a subscription with no period end outranks one that ends, when both give Plus", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId, { id: "sub_dated", currentPeriodEnd: future });
	await subscribe(t, user.userId, {
		id: "sub_open",
		recurringInterval: "year",
		currentPeriodEnd: null,
	});
	await subscribe(t, user.userId, {
		id: "sub_later",
		currentPeriodEnd: new Date(NOW + 300 * DAY).toISOString(),
	});
	expect(await user.as.query(api.billing.status, {})).toMatchObject({
		kind: "paid",
		renewsAt: null,
	});
});

test("a canceled subscription with no period end gives no Plus", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId, { status: "canceled", currentPeriodEnd: null });
	expect(await hasPlus(user)).toBe(false);
	expect(await user.as.query(api.billing.status, {})).toEqual({ kind: "lapsed", payerIsMe: true });
});

test("billing.startCheckout refuses someone who already pays", async () => {
	const { t, user } = await singleUser();
	await subscribe(t, user.userId);
	await expect(
		user.as.action(api.billing.startCheckout, {
			interval: "month",
			currency: "pen",
			returnTo: "/settings",
		}),
	).rejects.toThrow("Ya tienes Plus");
});

async function household() {
	const pair = await joinedCouple();
	const { ana, luis, t } = pair;
	await subscribe(t, ana.userId, { status: "canceled", currentPeriodEnd: past });
	await subscribe(t, luis.userId, { status: "canceled", currentPeriodEnd: past });
	return pair;
}

const view = (person: Awaited<ReturnType<typeof onboardUser>>) =>
	person.as.query(api.household.get, {});

test("in a household where only one pays, both have Plus and the payer is named", async () => {
	const { t, ana, luis } = await household();
	await subscribe(t, luis.userId);
	for (const person of [ana, luis]) {
		expect((await view(person))?.plus.active).toBe(true);
	}
	expect((await view(ana))?.plus).toEqual({ active: true, payerName: "Renzo", payerIsMe: false });
	expect((await view(luis))?.plus).toMatchObject({ payerName: "Renzo", payerIsMe: true });
});

test("the payer is whoever has a subscription now, and the owner when both do", async () => {
	const { t, ana, luis } = await household();
	await subscribe(t, luis.userId);
	expect((await view(ana))?.plus.payerName).toBe("Renzo");
	await subscribe(t, ana.userId);
	expect((await view(ana))?.plus.payerIsMe).toBe(true);
});

test("when nobody has Plus the household is read-only and names whose Plus ended", async () => {
	const { ana } = await household();
	expect((await view(ana))?.plus).toEqual({ active: false, payerName: "Camila", payerIsMe: true });
	await expect(
		ana.as.mutation(api.transactions.addIncome, { space: "household", amountCents: 100 }),
	).rejects.toThrow(READ_ONLY);
});

test("the migration clears the trial and gift fields and writes the Polar row of who pays; again, nothing changes", async () => {
	const { t, user } = await singleUser();
	const other = await onboardUser(t, "renzo@correo.com", "Renzo Paz");
	// As before this PR: a Polar subscription in the component and no Plus row yet.
	await subscribe(t, user.userId);
	await t.run(async (ctx) => {
		for (const row of await ctx.db.query("plusEntitlements").take(5)) {
			await ctx.db.delete("plusEntitlements", row._id);
		}
	});
	const old = {
		trialEndsAt: NOW,
		giftEndsAt: NOW,
		trialEndedSeenAt: NOW,
		trialReminderSeenAt: NOW,
	};
	await t.run(async (ctx) => {
		for (const profile of await ctx.db.query("profiles").take(5)) {
			await ctx.db.patch("profiles", profile._id, old);
		}
	});
	const snapshot = () =>
		t.run(async (ctx) => ({
			profiles: await ctx.db.query("profiles").take(5),
			plus: await ctx.db.query("plusEntitlements").take(5),
		}));
	expect(await hasPlus(user)).toBe(false);

	await t.mutation(internal.migration.clearTrialAndSyncPolar, {});
	const first = await snapshot();
	for (const profile of first.profiles) {
		expect(profile).not.toHaveProperty("trialEndsAt");
		expect(profile).not.toHaveProperty("giftEndsAt");
		expect(profile).not.toHaveProperty("trialEndedSeenAt");
		expect(profile).not.toHaveProperty("trialReminderSeenAt");
	}
	expect(await hasPlus(user)).toBe(true);
	expect(await hasPlus(other)).toBe(false);

	vi.setSystemTime(NOW + DAY);
	await t.mutation(internal.migration.clearTrialAndSyncPolar, {});
	expect(await snapshot()).toEqual(first);
});
