import { afterEach, expect, test, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import { splitIncome } from "../shared/budget";
import { getFirstCycleRange, getLimaDate } from "../shared/dates";
import { type Harness, harness, onboardUser, post, sendCode, signIn, START } from "./couple";

afterEach(() => {
	vi.useRealTimers();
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

test("anonymous gets null; new profile has no plan; complete sets plan, space and cycle", async () => {
	const t = harness();
	expect(await t.query(api.profiles.myProfile, {})).toBeNull();
	await expect(t.mutation(api.profiles.completeOnboarding, good)).rejects.toThrow(
		"Unauthenticated",
	);

	const ana = await signIn(t, "ana@correo.com", "Ana");
	expect(await ana.query(api.profiles.myProfile, {})).toEqual({
		userId: expect.any(String),
		name: "Ana",
		plan: null,
		nextPlan: null,
		hasHousehold: false,
		hasPlus: false,
		plusHistory: "none",
		welcomeSeen: false,
		deletionRunsAt: null,
	});

	const today = getLimaDate();
	const expectedCycle = getFirstCycleRange("monthly", "last", today);
	const allocation = splitIncome(good.todayCents, good.split);
	await ana.mutation(api.profiles.completeOnboarding, { ...good, name: "Ana" });
	expect(await ana.query(api.profiles.myProfile, {})).toEqual({
		userId: expect.any(String),
		name: "Ana",
		plan: planOnly,
		nextPlan: null,
		hasHousehold: false,
		hasPlus: false,
		plusHistory: "none",
		welcomeSeen: false,
		deletionRunsAt: null,
	});

	const first = await t.run(async (ctx) => {
		const spaces = await ctx.db.query("spaces").take(5);
		const cycles = await ctx.db.query("cycles").take(5);
		const commitments = await ctx.db.query("commitments").take(5);
		const incomes = await ctx.db
			.query("transactions")
			.withIndex("by_spaceId_kind", (q) => q.eq("spaceId", spaces[0]._id).eq("kind", "income"))
			.take(5);
		return { spaces, cycles, commitments, incomes };
	});
	expect(first.spaces).toHaveLength(1);
	expect(first.spaces[0]).toMatchObject({ kind: "personal" });
	expect(first.cycles).toHaveLength(1);
	expect(first.cycles[0]).toMatchObject({
		spaceId: first.spaces[0]._id,
		startDate: expectedCycle.startDate,
		endDate: expectedCycle.endDate,
		split: good.split,
		envelopes: allocation,
		carryIn: { needsCents: 0, wantsCents: 0 },
	});
	expect(first.cycles[0].closedAt).toBeUndefined();
	expect(first.incomes).toHaveLength(1);
	expect(first.incomes[0]).toMatchObject({
		kind: "income",
		amountCents: good.todayCents,
		allocation,
		date: today,
	});
	expect(first.commitments).toHaveLength(0);

	// A second call does not rewrite the plan or create another space or cycle.
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		cadence: "weekly",
		cycleStartDay: 1,
		split: { needs: 40, wants: 40, savings: 20 },
	});
	expect((await ana.query(api.profiles.myProfile, {}))?.plan).toEqual(planOnly);
	const second = await t.run(async (ctx) => {
		const spaces = await ctx.db.query("spaces").take(5);
		const cycles = await ctx.db.query("cycles").take(5);
		const commitments = await ctx.db.query("commitments").take(5);
		return {
			spaces: spaces.length,
			cycles: cycles.length,
			commitments: commitments.length,
			split: cycles[0]?.split,
		};
	});
	expect(second).toEqual({ spaces: 1, cycles: 1, commitments: 0, split: good.split });

	const luis = await signIn(t, "luis@correo.com", "Luis");
	expect(await luis.query(api.profiles.myProfile, {})).toEqual({
		userId: expect.any(String),
		name: "Luis",
		plan: null,
		nextPlan: null,
		hasHousehold: false,
		hasPlus: false,
		plusHistory: "none",
		welcomeSeen: false,
		deletionRunsAt: null,
	});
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

test("without a usual income the plan is saved without the key and Inicio reports null", async () => {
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
	const home = await ana.query(api.balances.getHome, { space: "personal", today: "2026-10-20" });
	expect(home.planIncomeCents).toBeNull();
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

test("a repeated call keeps one space, one cycle and one income, and the first plan", async () => {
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
		spaces: await ctx.db.query("spaces").take(5),
		cycles: await ctx.db.query("cycles").take(5),
		txs: await ctx.db.query("transactions").take(5),
		plan: (await ctx.db.query("profiles").take(1))[0].plan,
	}));
	expect(snap.spaces).toHaveLength(1);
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
	];
	for (const args of bad) {
		await expect(
			ana.mutation(api.profiles.completeOnboarding, args),
			JSON.stringify(args),
		).rejects.toThrow();
	}
	await ana.mutation(api.profiles.completeOnboarding, {
		...good,
		split: { needs: 33.33, wants: 33.33, savings: 33.34 },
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

test("a second code within 90 s is refused", async () => {
	const t = harness();
	await sendCode(t, "ana@correo.com");
	const again = await post(t, "/email-otp/send-verification-otp", {
		email: "ana@correo.com",
		type: "sign-in",
	});
	expect(again.status).toBe(429);
});

test("the welcome is marked once and stays seen", async () => {
	const t = harness();
	const user = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	const welcomeSeenAt = () =>
		t.run(async (ctx) => {
			const row = await ctx.db
				.query("profiles")
				.withIndex("by_userId", (q) => q.eq("userId", user.userId))
				.unique();
			return row?.welcomeSeenAt;
		});
	expect((await user.as.query(api.profiles.myProfile, {}))?.welcomeSeen).toBe(false);
	await user.as.mutation(api.profiles.markWelcomeSeen, {});
	expect((await user.as.query(api.profiles.myProfile, {}))?.welcomeSeen).toBe(true);

	// A second close on another device keeps the first one.
	vi.setSystemTime(Date.parse(START) + 24 * 60 * 60 * 1000);
	await user.as.mutation(api.profiles.markWelcomeSeen, {});
	expect(await welcomeSeenAt()).toBe(Date.parse(START));
});

test("without a session there is no welcome to mark", async () => {
	await expect(harness().mutation(api.profiles.markWelcomeSeen, {})).rejects.toThrow(
		"Unauthenticated",
	);
});
