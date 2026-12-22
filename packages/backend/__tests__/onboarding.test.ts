import { afterEach, expect, test, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import { splitIncome } from "../shared/format";

import { enter, type Harness, harness, post, sendCode, signIn, START } from "./harness";

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function findUser(t: Harness, email: string) {
	return t.query(components.betterAuth.adapter.findOne, {
		model: "user",
		where: [{ field: "email", value: email }],
	});
}

const good = {
	name: "Ana",
	cadence: "monthly" as const,
	cycleStartDay: "last" as const,
	incomeCents: 250000,
	todayCents: 250000,
	split: { needs: 50, wants: 30, savings: 20 },
};

const planOnly = {
	cadence: good.cadence,
	cycleStartDay: good.cycleStartDay,
	incomeCents: good.incomeCents,
};

test("an existing auth user without a profile can finish onboarding exactly once", async () => {
	const t = harness();
	const ana = await enter(t, "ana@correo.com", "Ana");
	await t.run(async (ctx) => {
		const profile = await ctx.db.query("profiles").unique();
		if (!profile) throw new Error("Expected profile on sign-up");
		await ctx.db.delete("profiles", profile._id);
	});
	expect(await ana.query(api.profiles.myProfile, {})).toEqual({
		id: expect.any(String),
		name: "Ana",
		email: "ana@correo.com",
		plan: null,
		termsAccepted: false,
	});
	await expect(ana.mutation(api.profiles.completeOnboarding, good)).rejects.toThrow(
		"Actualiza Quipu",
	);
	await ana.mutation(api.profiles.acceptTerms, {});
	await ana.mutation(api.profiles.completeOnboarding, good);
	await ana.mutation(api.profiles.completeOnboarding, good);
	expect(await ana.query(api.profiles.myProfile, {})).toEqual({
		id: expect.any(String),
		name: "Ana",
		email: "ana@correo.com",
		plan: planOnly,
		termsAccepted: true,
	});
	for (const table of ["profiles", "cycles", "transactions"] as const) {
		expect(await t.run((ctx) => ctx.db.query(table).take(2))).toHaveLength(1);
	}
});

test("Oct 20 with payday day 1 → cycle 20–31 with S/ 500 and plan.incomeCents 150000", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	// Lima is UTC−5; this instant is 20 Oct noon in Lima.
	vi.useFakeTimers({ now: new Date("2026-10-20T17:00:00.000Z") });
	const allocation = splitIncome(50_000, { needs: 50, wants: 30, savings: 20 });
	await ana.mutation(api.profiles.completeOnboarding, {
		name: "Ana",
		cadence: "monthly",
		cycleStartDay: 1,
		todayCents: 50_000,
		incomeCents: 150_000,
		split: { needs: 50, wants: 30, savings: 20 },
	});

	const snap = await t.run(async (ctx) => {
		const profile = (await ctx.db.query("profiles").take(1))[0];
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		const income = (
			await ctx.db
				.query("transactions")
				.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
				.take(5)
		).find((row) => row.kind === "income");
		return { plan: profile.plan, cycle, income };
	});

	expect(snap.plan?.incomeCents).toBe(150_000);
	expect(snap.cycle).toMatchObject({
		startDate: "2026-10-20",
		endDate: "2026-10-31",
		envelopes: allocation,
	});
	expect(snap.income).toMatchObject({
		kind: "income",
		amountCents: 50_000,
		allocation,
		date: "2026-10-20",
	});
});

test("S/ 0 today creates the cycle with no income movement", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		todayCents: 0,
	});

	const snap = await t.run(async (ctx) => {
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		const txs = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.take(5);
		return { envelopes: cycle.envelopes, txs };
	});

	expect(snap.envelopes).toEqual({ needsCents: 0, wantsCents: 0, savingsCents: 0 });
	expect(snap.txs).toHaveLength(0);
});

test("without a usual income the plan is saved without the key", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	vi.useFakeTimers({ now: new Date("2026-10-20T17:00:00.000Z") });
	await ana.mutation(api.profiles.completeOnboarding, {
		name: "Ana",
		cadence: "monthly",
		cycleStartDay: 1,
		todayCents: 0,
		split: { needs: 50, wants: 30, savings: 20 },
	});

	const plan = await t.run(async (ctx) => (await ctx.db.query("profiles").take(1))[0].plan);
	expect(plan).toEqual({ cadence: "monthly", cycleStartDay: 1 });
	expect(plan).not.toHaveProperty("incomeCents");
});

test("payday today starts a full cycle with the income in it", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	vi.useFakeTimers({ now: new Date("2026-10-01T17:00:00.000Z") });
	await ana.mutation(api.profiles.completeOnboarding, { ...good, cycleStartDay: 1 });

	const snap = await t.run(async (ctx) => ({
		cycle: (await ctx.db.query("cycles").take(1))[0],
		incomes: await ctx.db.query("transactions").take(5),
	}));
	expect(snap.cycle).toMatchObject({ startDate: "2026-10-01", endDate: "2026-10-31" });
	expect(snap.incomes).toHaveLength(1);
	expect(snap.incomes[0]).toMatchObject({
		kind: "income",
		cycleId: snap.cycle._id,
		date: "2026-10-01",
		amountCents: good.todayCents,
	});
});

test("a repeated call keeps one cycle and one income, and the first plan", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	await ana.mutation(api.profiles.completeOnboarding, { ...good, name: "Ana" });
	await ana.mutation(api.profiles.completeOnboarding, { ...good, name: "Ana" });
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		cadence: "weekly",
		cycleStartDay: 0,
		incomeCents: 1_000,
	});

	const snap = await t.run(async (ctx) => ({
		cycles: await ctx.db.query("cycles").take(5),
		txs: await ctx.db.query("transactions").take(5),
		plan: (await ctx.db.query("profiles").take(1))[0].plan,
	}));

	expect(snap.cycles).toHaveLength(1);
	expect(snap.txs).toHaveLength(1);
	expect(snap.plan).toEqual(planOnly);
});

test("anonymous cannot onboard", async () => {
	const t = harness();
	await expect(t.mutation(api.profiles.completeOnboarding, good)).rejects.toThrow();
});

test("rejects invalid values", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	const bad = [
		{ ...good, incomeCents: 0 },
		{ ...good, incomeCents: -5 },
		{ ...good, incomeCents: 12.5 },
		{ ...good, incomeCents: Number.NaN },
		{ ...good, todayCents: -5 },
		{ ...good, todayCents: 12.5 },
		{ ...good, cadence: "weekly" as const, cycleStartDay: "last" as const },
		{ ...good, cadence: "weekly" as const, cycleStartDay: 7 },
		{ ...good, cycleStartDay: 0 },
		{ ...good, cycleStartDay: 32 },
		{ ...good, cadence: "biweekly" as const, cycleStartDay: 1.5 },
		{ ...good, split: { needs: 50, wants: 30, savings: 30 } },
		{ ...good, split: { needs: 120, wants: -20, savings: 0 } },
		{ ...good, split: { needs: 33.33, wants: 33.33, savings: 33.34 } },
	];
	for (const args of bad) {
		await expect(
			ana.mutation(api.profiles.completeOnboarding, args),
			JSON.stringify(args),
		).rejects.toThrow();
	}
	// The same limit as a movement: the first income has to be correctable later.
	for (const over of [{ incomeCents: 100_000_001 }, { todayCents: 100_000_001 }]) {
		await expect(
			ana.mutation(api.profiles.completeOnboarding, { ...good, ...over }),
		).rejects.toThrow("El monto máximo es S/ 1 000 000");
	}
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		split: { needs: 33, wants: 33, savings: 34 },
	});
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		cadence: "biweekly",
		cycleStartDay: 15,
	});
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		cadence: "weekly",
		cycleStartDay: 0,
	});
});

test("asking for a code creates nothing; the account appears when the code is verified, with an empty name", async () => {
	const t = harness();
	const otp = await sendCode(t, "eva@correo.com");
	expect(await findUser(t, "eva@correo.com")).toBeNull();

	const res = await post(t, "/sign-in/email-otp", { email: "eva@correo.com", otp });
	expect(res.status, await res.clone().text()).toBe(200);
	expect((await findUser(t, "eva@correo.com"))?.name).toBe("");
});

test("onboarding saves the trimmed name with the plan, and refuses a blank or too long one", async () => {
	const t = harness();
	const otp = await sendCode(t, "eva@correo.com");
	await post(t, "/sign-in/email-otp", { email: "eva@correo.com", otp });
	const user = await findUser(t, "eva@correo.com");
	const session = await t.query(components.betterAuth.adapter.findOne, {
		model: "session",
		where: [{ field: "userId", value: user._id }],
	});
	const eva = t.withIdentity({ subject: user._id, sessionId: session._id });
	expect((await eva.query(api.profiles.myProfile, {}))?.name).toBe("");
	await eva.mutation(api.profiles.acceptTerms, {});

	for (const name of ["", "   ", "x".repeat(41)]) {
		await expect(
			eva.mutation(api.profiles.completeOnboarding, { ...good, name }),
			JSON.stringify(name),
		).rejects.toThrow();
	}
	expect(await eva.query(api.profiles.myProfile, {})).toMatchObject({ name: "", plan: null });

	await eva.mutation(api.profiles.completeOnboarding, { ...good, name: "  Eva Luz  " });
	expect(await eva.query(api.profiles.myProfile, {})).toMatchObject({
		name: "Eva Luz",
		plan: planOnly,
	});
});

const askCode = async (t: Harness) =>
	(await post(t, "/email-otp/send-verification-otp", { email: "ana@correo.com", type: "sign-in" }))
		.status;
const enterCode = async (t: Harness, otp?: string) =>
	(await post(t, "/sign-in/email-otp", { email: "ana@correo.com", otp, name: "Ana" })).status;
const wrong = (otp?: string) => (otp === "000000" ? "111111" : "000000");

test("asked again within 90 s, no other code is sent and the first one works", async () => {
	vi.useFakeTimers({ now: new Date(START) });
	const t = harness();
	const code = await sendCode(t, "ana@correo.com");
	expect(code).toMatch(/^\d{6}$/);
	// Two wrong tries leave one more.
	expect([await enterCode(t, wrong(code)), await enterCode(t, wrong(code))]).toEqual([400, 400]);
	vi.advanceTimersByTime(89_000);
	expect(await sendCode(t, "ana@correo.com")).toBeUndefined();
	expect(await enterCode(t, code)).toBe(200);
});

test("asked again within 90 s, a used code says to wait, and then another one works", async () => {
	vi.useFakeTimers({ now: new Date(START) });
	const t = harness();
	expect(await enterCode(t, await sendCode(t, "ana@correo.com"))).toBe(200);
	expect(await askCode(t)).toBe(429);
	vi.advanceTimersByTime(90_000);
	expect(await enterCode(t, await sendCode(t, "ana@correo.com"))).toBe(200);
});

test("asked again within 90 s, a code with no tries left says to wait", async () => {
	vi.useFakeTimers({ now: new Date(START) });
	const t = harness();
	const code = await sendCode(t, "ana@correo.com");
	for (let tries = 1; tries <= 3; tries++) expect(await enterCode(t, wrong(code))).toBe(400);
	expect(await askCode(t)).toBe(429);
	// The right one no longer works either.
	expect(await enterCode(t, code)).toBe(403);
	expect(await askCode(t)).toBe(429);
});

test("past 6 codes in an hour it says to wait: «Reenviar» does not pretend it sent another", async () => {
	vi.useFakeTimers({ now: new Date(START) });
	// The hour starts with the first code, not at a random minute.
	vi.spyOn(Math, "random").mockReturnValue(0);
	const t = harness();
	for (let sent = 1; sent <= 6; sent++) {
		expect(await sendCode(t, "ana@correo.com")).toMatch(/^\d{6}$/);
		vi.advanceTimersByTime(91_000);
	}
	expect(await askCode(t)).toBe(429);
});
