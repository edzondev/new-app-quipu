import { afterEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import {
	couple,
	DAY,
	harness,
	joinedCouple,
	onboardUser,
	START,
	startUser,
	subscribe,
} from "./couple";

afterEach(() => {
	vi.useRealTimers();
});

const NOW = Date.parse(START);
const iso = (ms: number) => new Date(ms).toISOString();
const ENDS = NOW + 30 * DAY;

type Person = Awaited<ReturnType<typeof startUser>>;
const status = (person: Person) => person.as.query(api.billing.status, {});

async function freeUser() {
	const t = harness();
	const user = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	return { t, user };
}

test("someone who never paid is on Gratis", async () => {
	const user = await onboardUser(harness(), "camila@correo.com", "Camila Rojas");
	expect(await status(user)).toEqual({ kind: "free" });
});

test.each([
	["monthly", {}, {}],
	[
		"annual",
		{ recurringInterval: "year", amount: 11990 },
		{ interval: "year", amountCents: 11990 },
	],
	["trialing", { status: "trialing" }, {}],
	["with no period end", { currentPeriodEnd: null }, { renewsAt: null }],
	["billed in dollars", { currency: "usd", amount: 499 }, { amountCents: null }],
] as const)("a %s subscription is paid, with no Polar ids", async (_name, over, shown) => {
	const { t, user } = await freeUser();
	await subscribe(t, user.userId, over);
	expect(await status(user)).toEqual({
		kind: "paid",
		interval: "month",
		amountCents: 1490,
		renewsAt: ENDS,
		...shown,
	});
});

test("a failed charge is pastDue", async () => {
	const { t, user } = await freeUser();
	await subscribe(t, user.userId, { status: "past_due" });
	expect(await status(user)).toEqual({ kind: "pastDue", interval: "month" });
});

test.each([
	["set to cancel at period end", { cancelAtPeriodEnd: true }],
	["canceled with its period still running", { status: "canceled" }],
] as const)("a subscription %s is ending", async (_name, over) => {
	const { t, user } = await freeUser();
	await subscribe(t, user.userId, over);
	expect(await status(user)).toEqual({ kind: "ending", interval: "month", endsAt: ENDS });
});

test("a canceled subscription whose period closed is lapsed", async () => {
	const { t, user } = await freeUser();
	await subscribe(t, user.userId, { status: "canceled", currentPeriodEnd: iso(NOW - DAY) });
	expect(await status(user)).toEqual({ kind: "lapsed", payerIsMe: true });
});

test("in a household the payer is paid and the partner sees the household's Plus", async () => {
	const { t, ana, luis } = await joinedCouple();
	await subscribe(t, ana.userId, { status: "canceled", currentPeriodEnd: iso(NOW - DAY) });
	expect(await status(luis)).toMatchObject({ kind: "paid" });
	expect(await status(ana)).toEqual({ kind: "household", payerName: "Renzo" });
});

test("a guest who never paid, in a household whose owner pays, sees the owner has Plus", async () => {
	const t = harness();
	const ana = await startUser(t, "camila@correo.com", "Camila Rojas");
	const luis = await onboardUser(t, "renzo@correo.com", "Renzo Paz");
	const { code } = await ana.as.mutation(api.household.createHousehold, {});
	await luis.as.mutation(api.household.joinHousehold, { code });
	expect(await status(luis)).toEqual({ kind: "household", payerName: "Camila" });
	expect(await status(ana)).toMatchObject({ kind: "paid" });
});

test("when nobody has Plus, whoever paid first is told to renew and the other to pay", async () => {
	const { t, ana, luis } = await joinedCouple();
	for (const person of [ana, luis]) {
		await subscribe(t, person.userId, { status: "canceled", currentPeriodEnd: iso(NOW - DAY) });
	}
	expect(await status(ana)).toEqual({ kind: "lapsed", payerIsMe: true });
	expect(await status(luis)).toEqual({ kind: "lapsed", payerIsMe: false });
});

test("an owner waiting for a partner keeps their own subscription", async () => {
	const { ana } = await couple();
	expect(await status(ana)).toMatchObject({ kind: "paid" });
});

test("signed out there is no status", async () => {
	expect(await harness().query(api.billing.status, {})).toBeNull();
});
