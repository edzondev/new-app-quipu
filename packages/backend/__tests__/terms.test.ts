import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { TERMS_VERSION } from "../shared/terms";
import { enter, goTo, type Harness, harness, onboardUser, START } from "./harness";
import { languageModel, modelSays } from "./openai-mock";

const OLD_APP = "Actualiza Quipu para continuar.";

const setup = {
	name: "Ana",
	cadence: "monthly" as const,
	cycleStartDay: 1,
	incomeCents: 250_000,
	todayCents: 80_000,
	split: { needs: 50, wants: 30, savings: 20 },
};

const profiles = (t: Harness) => t.run((ctx) => ctx.db.query("profiles").take(5));

beforeEach(() => {
	languageModel.doGenerateCalls.length = 0;
});
afterEach(() => {
	vi.useRealTimers();
});

test("a new account has accepted nothing until it does, and then the version and the date are kept", async () => {
	const t = harness();
	vi.useFakeTimers({ now: new Date(START) });
	const ana = await enter(t, "ana@correo.com", "Ana");
	expect((await profiles(t))[0]).not.toHaveProperty("terms");
	expect(await ana.query(api.profiles.myProfile, {})).toMatchObject({ termsAccepted: false });

	await ana.mutation(api.profiles.acceptTerms, {});
	expect((await profiles(t))[0]?.terms).toEqual({
		version: TERMS_VERSION,
		acceptedAt: Date.parse(START),
	});
	expect(await ana.query(api.profiles.myProfile, {})).toMatchObject({ termsAccepted: true });
});

test("accepting twice keeps the first date, and accepts for no one else", async () => {
	const t = harness();
	vi.useFakeTimers({ now: new Date(START) });
	const ana = await enter(t, "ana@correo.com", "Ana");
	const luis = await enter(t, "luis@correo.com", "Luis");
	await ana.mutation(api.profiles.acceptTerms, {});
	goTo("2026-10-25");
	await ana.mutation(api.profiles.acceptTerms, {});

	const [first, second] = await profiles(t);
	expect(first?.terms?.acceptedAt).toBe(Date.parse(START));
	expect(second).not.toHaveProperty("terms");
	expect(await luis.query(api.profiles.myProfile, {})).toMatchObject({ termsAccepted: false });
});

test("without accepting nothing about the person's money is saved or sent to the AI", async () => {
	const t = harness();
	const ana = await enter(t, "ana@correo.com", "Ana");
	await expect(ana.mutation(api.profiles.completeOnboarding, setup)).rejects.toThrow(OLD_APP);
	await expect(
		ana.action(api.interpreter.interpretSetup, { text: "gano 2500 y hoy tengo 800" }),
	).rejects.toThrow(OLD_APP);

	expect(languageModel.doGenerateCalls).toHaveLength(0);
	for (const table of ["cycles", "transactions"] as const)
		expect(await t.run((ctx) => ctx.db.query(table).take(1))).toEqual([]);
	expect((await profiles(t))[0]).not.toHaveProperty("plan");

	await ana.mutation(api.profiles.acceptTerms, {});
	modelSays(JSON.stringify({ income: 2500, today: 800 }));
	expect(
		await ana.action(api.interpreter.interpretSetup, { text: "gano 2500 y hoy tengo 800" }),
	).toEqual({ incomeCents: 250_000, todayCents: 80_000 });
	await ana.mutation(api.profiles.completeOnboarding, setup);
	expect(await ana.query(api.profiles.myProfile, {})).toMatchObject({
		plan: { incomeCents: 250_000 },
		termsAccepted: true,
	});
});

test("with an older version accepted, the person is asked again and keeps everything", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const [before] = await profiles(t);
	if (!before) throw new Error("Expected a profile");
	const old = { version: "2.0", acceptedAt: 1 };
	await t.run((ctx) => ctx.db.patch("profiles", before._id, { terms: old }));
	expect(await as.query(api.profiles.myProfile, {})).toMatchObject({
		plan: before.plan,
		termsAccepted: false,
	});

	await as.mutation(api.profiles.acceptTerms, {});
	expect((await profiles(t))[0]).toEqual({
		...before,
		terms: { version: TERMS_VERSION, acceptedAt: Date.parse(START) },
	});
});

test("an account from before, with a plan and nothing accepted, keeps working while it is asked", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const [profile] = await profiles(t);
	if (!profile) throw new Error("Expected a profile");
	await t.run((ctx) => ctx.db.patch("profiles", profile._id, { terms: undefined }));

	expect(await as.query(api.profiles.myProfile, {})).toMatchObject({ termsAccepted: false });
	await as.mutation(api.transactions.addExpense, { amountCents: 1_250, envelope: "needs" });
	expect(await as.query(api.transactions.exportCsv, {})).toContain("12.50");
});

test("no one accepts without a session", async () => {
	const t = harness();
	await expect(t.mutation(api.profiles.acceptTerms, {})).rejects.toThrow();
	expect(await profiles(t)).toEqual([]);
});

test("the acceptance goes with the account", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	expect((await profiles(t))[0]?.terms?.version).toBe(TERMS_VERSION);
	await as.action(api.accountDeletion.deleteAccount, {});
	expect(await profiles(t)).toEqual([]);
});
