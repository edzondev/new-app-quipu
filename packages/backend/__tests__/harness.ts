import polarTest from "@convex-dev/polar/test";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import resendTest from "@convex-dev/resend/test";
import { convexTest } from "convex-test";
import { expect, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import type { Doc, Id } from "../convex/_generated/dataModel";
import type { Subscription } from "@convex-dev/polar";
import authSchema from "../convex/betterAuth/schema";
import schema from "../convex/schema";
import { getLimaDate, splitIncome } from "../shared/format";

export const DAY = 24 * 60 * 60 * 1000;
export const START = "2026-10-20T17:00:00.000Z";
export const TODAY = "2026-10-20";

const modules = import.meta.glob("../convex/**/*.ts");
const componentModules = import.meta.glob("../convex/betterAuth/**/*.ts");

export function harness() {
	const t = convexTest(schema, modules);
	t.registerComponent("betterAuth", authSchema, componentModules);
	polarTest.register(t);
	resendTest.register(t);
	rateLimiterTest.register(t);
	return t;
}

export type Harness = ReturnType<typeof harness>;

export function post(t: Harness, path: string, body: object) {
	return t.fetch(`/api/auth${path}`, {
		method: "POST",
		headers: { "content-type": "application/json", origin: "http://localhost:3000" },
		body: JSON.stringify(body),
	});
}

export async function sendCode(t: Harness, email: string) {
	const lines: string[] = [];
	const log = console.log;
	console.log = (...args: unknown[]) => lines.push(args.map(String).join(" "));
	try {
		const sent = await post(t, "/email-otp/send-verification-otp", { email, type: "sign-in" });
		expect(sent.ok, await sent.clone().text()).toBe(true);
	} finally {
		console.log = log;
	}
	return lines.find((l) => l.startsWith(`OTP ${email}: `))?.slice(`OTP ${email}: `.length);
}

async function login(t: Harness, email: string, name: string) {
	const otp = await sendCode(t, email);
	const res = await post(t, "/sign-in/email-otp", { email, otp, name });
	expect(res.status, await res.clone().text()).toBe(200);
	const user = await t.query(components.betterAuth.adapter.findOne, {
		model: "user",
		where: [{ field: "email", value: email }],
	});
	const session = await t.query(components.betterAuth.adapter.findOne, {
		model: "session",
		where: [{ field: "userId", value: user._id }],
	});
	return { user, session };
}

/** Their code was right and nothing else: «Antes de seguir» comes next. */
export async function enter(t: Harness, email: string, name: string) {
	const { user, session } = await login(t, email, name);
	return t.withIdentity({ subject: user._id, sessionId: session._id });
}

/** In, with the terms accepted. */
export async function signIn(t: Harness, email: string, name: string) {
	const as = await enter(t, email, name);
	await as.mutation(api.profiles.acceptTerms, {});
	return as;
}

async function signUp(t: Harness, email: string, name: string) {
	const { user } = await login(t, email, name);
	// Stretch the 7-day session so tests can jump weeks ahead.
	await t.mutation(components.betterAuth.adapter.updateOne, {
		input: {
			model: "session",
			where: [{ field: "userId", value: user._id }],
			update: { expiresAt: Date.UTC(2028, 0, 1) },
		},
	});
	const session = await t.query(components.betterAuth.adapter.findOne, {
		model: "session",
		where: [{ field: "userId", value: user._id }],
	});
	const as = t.withIdentity({ subject: user._id, sessionId: session._id });
	await as.mutation(api.profiles.acceptTerms, {});
	return { as, userId: user._id };
}

const monthly15 = {
	cadence: "monthly" as const,
	cycleStartDay: 15,
	todayCents: 50_000,
	incomeCents: 150_000,
	split: { needs: 60, wants: 20, savings: 20 },
};

/** A person who finished Primeros pasos, on Gratis, under the fake clock. */
export async function onboardUser(t: Harness, email: string, name: string) {
	vi.useFakeTimers({ now: new Date(START) });
	const user = await signUp(t, email, name);
	await user.as.mutation(api.profiles.completeOnboarding, { ...monthly15, name });
	return user;
}

export type Split = { needs: number; wants: number; savings: number };
type Extra = { type: "bonus"; toSavings: boolean };

/** Noon in Lima of that day, on the fake clock. */
export const goTo = (day: string) => vi.setSystemTime(new Date(`${day}T17:00:00Z`));

/** onboardUser: S/ 500 at 60/20/20, so S/ 300, S/ 100 and S/ 100. Cycle from 20 Oct to 14 Nov. */
export async function person(t: Harness, email: string, name: string) {
	const { as, userId } = await onboardUser(t, email, name);
	const home = () => as.query(api.balances.getHome, { today: getLimaDate() });
	const rows = async () => (await as.query(api.transactions.list, { today: getLimaDate() })).rows;
	const row = async (id: Id<"transactions">) => (await rows()).find((one) => one.id === id);
	const note = async (amountCents: number, extra?: Extra, forNextCycle?: boolean) => {
		const [id] = await as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "income", amountCents, extra, forNextCycle }],
		});
		if (!id) throw new Error("The income was not saved");
		return id;
	};
	const correct = (id: Id<"transactions">, amountCents: number, concept?: string) =>
		as.mutation(api.transactions.updateIncome, { id, amountCents, note: concept });
	const setSplit = (split: Split) => as.mutation(api.cycles.setSplit, { split });
	const setPayday = (day: number) => as.mutation(api.profiles.setPayday, { day });
	const spend = (amountCents: number, envelope: "needs" | "wants" = "needs") =>
		as.mutation(api.transactions.addExpense, { amountCents, envelope });
	const save = (amountCents: number, goalId?: Id<"goals">) =>
		as.mutation(api.transactions.addSaving, { amountCents, goalId });
	return { t, as, userId, home, rows, row, note, correct, setSplit, setPayday, spend, save };
}

export type Person = Awaited<ReturnType<typeof person>>;
export const ana = () => person(harness(), "ana@correo.com", "Ana");

/** Everything the server keeps of a person: their cycles, their movements and their goals. */
export function stored({ t, userId }: Person) {
	return t.run(async (ctx) => {
		const cycles: Doc<"cycles">[] = [];
		const movements: Doc<"transactions">[] = [];
		const goals: Doc<"goals">[] = [];
		for await (const one of ctx.db.query("cycles")) if (one.userId === userId) cycles.push(one);
		for await (const one of ctx.db.query("transactions"))
			if (one.userId === userId) movements.push(one);
		for await (const one of ctx.db.query("goals")) if (one.userId === userId) goals.push(one);
		return { cycles, movements, goals };
	});
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** No cent is lost or made up: what came in is in an envelope, spent or saved. */
export async function expectItAddsUp(who: Person) {
	const { cycles, movements } = await stored(who);
	const open = cycles.filter((cycle) => cycle.closedAt === undefined);
	expect(open).toHaveLength(1);
	const [cycle] = open;
	if (!cycle) throw new Error("No open cycle");
	const { envelopes, carryIn, movedCents = 0 } = cycle;

	const incomes = movements.flatMap((one) => (one.kind === "income" ? [one] : []));
	for (const { allocation, amountCents, toSavings } of incomes) {
		const parts = [allocation.needsCents, allocation.wantsCents, allocation.savingsCents];
		expect(sum(parts)).toBe(amountCents);
		expect(parts.every((part) => Number.isSafeInteger(part) && part >= 0)).toBe(true);
		if (toSavings) expect(allocation.savingsCents).toBe(amountCents);
	}

	const received = incomes.filter((one) => !one.forNextCycle);
	const amountsOf = (kind: "expense" | "saving") =>
		sum(movements.filter((one) => one.kind === kind).map((one) => one.amountCents));
	expect(envelopes.needsCents + envelopes.wantsCents + envelopes.savingsCents).toBe(
		sum(received.map((one) => one.amountCents)) - amountsOf("expense") - amountsOf("saving"),
	);

	// Necesidades and Gustos, each on its own, from the movements of the open cycle.
	const here = received.filter((one) => one.cycleId === cycle._id);
	const spentFrom = (envelope: "needs" | "wants") =>
		sum(
			movements.flatMap((one) =>
				one.kind === "expense" && one.cycleId === cycle._id && one.envelope === envelope
					? [one.amountCents]
					: [],
			),
		);
	expect(envelopes.needsCents).toBe(
		carryIn.needsCents +
			sum(here.map((one) => one.allocation.needsCents)) -
			spentFrom("needs") -
			movedCents,
	);
	expect(envelopes.wantsCents).toBe(
		carryIn.wantsCents +
			sum(here.map((one) => one.allocation.wantsCents)) -
			spentFrom("wants") +
			movedCents,
	);
	expect(envelopes.savingsCents).toBeGreaterThanOrEqual(0);
}

/** The open cycle's incomes are under `split`, or Ahorro keeps only what was already set aside. */
export async function expectSplit(who: Person, split: Split) {
	const [rows, home] = [await who.rows(), await who.home()];
	expect(home.split).toEqual(split);
	for (const { kind, amountCents, allocation, toSavings, startsOn } of rows) {
		if (kind !== "income" || toSavings) continue;
		if (startsOn === null && home.savingsCents === 0)
			expect(allocation?.savingsCents).toBeGreaterThanOrEqual(
				splitIncome(amountCents, split).savingsCents,
			);
		else expect(allocation).toEqual(splitIncome(amountCents, split));
	}
}

/** What was refused left everything as it was. */
export async function expectRefused(who: Person, change: () => Promise<unknown>, message: string) {
	const before = await stored(who);
	await expect(change()).rejects.toThrow(message);
	expect(await stored(who)).toEqual(before);
}

const subscriptionBase: Subscription = {
	id: "sub_test",
	customerId: "cus_test",
	createdAt: START,
	modifiedAt: START,
	productId: "prod_plus_monthly",
	checkoutId: null,
	amount: 1490,
	currency: "pen",
	recurringInterval: "month",
	status: "active",
	currentPeriodStart: START,
	currentPeriodEnd: new Date(Date.parse(START) + 30 * DAY).toISOString(),
	cancelAtPeriodEnd: false,
	startedAt: START,
	endedAt: null,
	metadata: {},
};

/** Links the person to a Polar customer, stores a subscription, as the webhook does. */
export async function subscribe(t: Harness, userId: string, over: Partial<Subscription> = {}) {
	await t.mutation(components.polar.lib.insertCustomer, { id: `cus_${userId}`, userId });
	await t.mutation(components.polar.lib.updateSubscription, {
		subscription: {
			...subscriptionBase,
			id: `sub_${userId}`,
			customerId: `cus_${userId}`,
			...over,
		},
	});
}
