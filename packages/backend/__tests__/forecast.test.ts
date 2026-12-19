// The cycle's warning on Inicio, and moving money between Necesidades and Gustos.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { type Harness, harness, onboardUser, subscribe } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

// onboardUser: S/ 500 at 60/20/20, so S/ 300, S/ 100 and S/ 100. Cycle from 20 Oct to 14 Nov:
// 26 days.

type Person = Awaited<ReturnType<typeof onboardUser>>;

async function ana(plus = true) {
	const t = harness();
	const person = await onboardUser(t, "ana@correo.com", "Ana");
	if (plus) await subscribe(t, person.userId);
	return { t, person, ...use(person) };
}

function use(person: Person) {
	const home = (today: string) => person.as.query(api.balances.getHome, { today });
	const forecast = (today: string) => person.as.query(api.balances.forecast, { today });
	const move = (to: "needs" | "wants", amountCents: number) =>
		person.as.mutation(api.cycles.move, { to, amountCents });
	const spend = (envelope: "needs" | "wants", amountCents: number, date: string) =>
		person.as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "expense", envelope, amountCents, note: "Salida", date }],
		});
	return { home, forecast, move, spend };
}

/** Lima at noon on that day. */
const at = (date: string) => vi.setSystemTime(new Date(`${date}T17:00:00Z`));

describe("the warning", () => {
	test("in the first two days says nothing, even after spending it all at once", async () => {
		const { forecast, spend } = await ana();
		await spend("wants", 9_000, "2026-10-20");
		expect(await forecast("2026-10-20")).toBeNull();
		at("2026-10-21");
		expect(await forecast("2026-10-21")).toBeNull();
	});

	test("with spends at the plan's pace says nothing, nor when it lasts to the last day", async () => {
		const { forecast, spend } = await ana();
		at("2026-10-24");
		// Five days of 26 at the plan's pace: S/ 57.69 of Necesidades and S/ 19.23 of Gustos.
		await spend("needs", 5_769, "2026-10-24");
		await spend("wants", 1_923, "2026-10-24");
		// The S/ 80.77 left of Gustos reach the 21 days after today, the last one included.
		expect(await forecast("2026-10-24")).toBeNull();
		// One cent more and they reach 20: the last day is short.
		await spend("wants", 1, "2026-10-24");
		expect(await forecast("2026-10-24")).toMatchObject({
			envelope: "wants",
			endsOn: "2026-11-13",
		});
	});

	test("spending fast says the day it runs out, and what Necesidades can give without falling short", async () => {
		const { forecast, spend } = await ana();
		at("2026-10-24");
		await spend("wants", 6_000, "2026-10-22");
		// S/ 40 left at S/ 12 a day reaches 3 days, and 21 come after today. To last, Gustos needs
		// S/ 212 more, and Necesidades keeps S/ 242.31 of its S/ 300 for those 21 of 26 days: S/ 57.69
		// to give, S/ 57 in whole soles.
		expect(await forecast("2026-10-24")).toEqual({
			envelope: "wants",
			endsOn: "2026-10-27",
			moveCents: 5_700,
		});
	});

	test("Necesidades can run out too, and Gustos gives what it can spare", async () => {
		const { forecast, spend } = await ana();
		at("2026-10-29");
		// Day 10: S/ 250 of S/ 300 spent reaches 2 days of the 16 after today.
		await spend("needs", 25_000, "2026-10-29");
		const warning = await forecast("2026-10-29");
		expect(warning).toMatchObject({ envelope: "needs", endsOn: "2026-10-31" });
		// Gustos keeps S/ 61.54 of its S/ 100 for 16 of 26 days.
		expect(warning?.moveCents).toBe(3_800);
	});

	test("when the other envelope has nothing to spare, warns without a move", async () => {
		const { forecast, spend } = await ana();
		at("2026-10-24");
		await spend("wants", 6_000, "2026-10-22");
		await spend("needs", 10_000, "2026-10-22");
		expect(await forecast("2026-10-24")).toEqual({
			envelope: "wants",
			endsOn: "2026-10-27",
			moveCents: 0,
		});
	});

	test("an envelope already empty is not warned about: Inicio says so", async () => {
		const { forecast, spend } = await ana();
		at("2026-10-24");
		await spend("wants", 10_000, "2026-10-22");
		expect(await forecast("2026-10-24")).toBeNull();
	});

	test("after the move it asks for nothing more from Necesidades", async () => {
		const { forecast, move, spend } = await ana();
		at("2026-10-24");
		await spend("wants", 6_000, "2026-10-22");
		await move("wants", 5_700);
		// S/ 97 at S/ 12 a day: 8 days.
		expect(await forecast("2026-10-24")).toEqual({
			envelope: "wants",
			endsOn: "2026-11-01",
			moveCents: 0,
		});
	});

	test("is Quipu Plus: Gratis and Plus that ended get nothing", async () => {
		const { t, person, forecast, spend } = await ana(false);
		at("2026-10-24");
		await spend("wants", 6_000, "2026-10-22");
		expect(await forecast("2026-10-24")).toBeNull();
		await subscribe(t, person.userId, { status: "canceled" });
		expect(await forecast("2026-10-24")).toBeNull();
	});

	test("is each person's own", async () => {
		const { t, spend } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		await subscribe(t, luis.userId);
		at("2026-10-24");
		await spend("wants", 6_000, "2026-10-22");
		expect(await use(luis).forecast("2026-10-24")).toBeNull();
	});
});

describe("moving between envelopes", () => {
	const total = (home: Awaited<ReturnType<ReturnType<typeof use>["home"]>>) =>
		home.needsCents + home.wantsCents + home.savingsCents;

	test("moves every cent, keeps the total and what was assigned, and Deshacer leaves it as it was", async () => {
		const { home, move } = await ana(false);
		const before = await home("2026-10-20");
		await move("wants", 4_601);
		const after = await home("2026-10-20");
		expect(after).toMatchObject({
			needsCents: before.needsCents - 4_601,
			wantsCents: before.wantsCents + 4_601,
			savingsCents: before.savingsCents,
			assigned: {
				needsCents: before.assigned.needsCents - 4_601,
				wantsCents: before.assigned.wantsCents + 4_601,
			},
		});
		expect(total(after)).toBe(total(before));
		await move("needs", 4_601);
		expect(await home("2026-10-20")).toEqual(before);
	});

	test("one cent at a time, back and forth, loses none", async () => {
		const { home, move } = await ana(false);
		const before = await home("2026-10-20");
		for (const to of ["wants", "wants", "needs", "wants", "needs", "needs"] as const)
			await move(to, 1);
		expect(await home("2026-10-20")).toEqual(before);
	});

	test("moves all of an envelope, and not a cent more", async () => {
		const { home, move } = await ana(false);
		const before = await home("2026-10-20");
		await expect(move("needs", before.wantsCents + 1)).rejects.toThrow(/No alcanza/);
		await move("needs", before.wantsCents);
		expect((await home("2026-10-20")).wantsCents).toBe(0);
		await expect(move("needs", 1)).rejects.toThrow(/No alcanza/);
	});

	test.each([
		["zero", 0],
		["less than zero", -100],
		["part of a cent", 12.5],
		["more than any amount", Number.MAX_SAFE_INTEGER + 2],
	])("%s is rejected and nothing moves", async (_, amountCents) => {
		const { home, move } = await ana(false);
		const before = await home("2026-10-20");
		await expect(move("wants", amountCents)).rejects.toThrow(/No alcanza/);
		expect(await home("2026-10-20")).toEqual(before);
	});

	test("Ahorro is not one of them", async () => {
		const { person } = await ana(false);
		await expect(
			// @ts-expect-error Ahorro cannot be given or taken here.
			person.as.mutation(api.cycles.move, { to: "savings", amountCents: 100 }),
		).rejects.toThrow();
	});

	test("moves only the person's own, and needs a session", async () => {
		const { t, move } = await ana(false);
		const luis = use(await onboardUser(t, "luis@correo.com", "Luis"));
		const his = await luis.home("2026-10-20");
		await move("wants", 1_000);
		expect(await luis.home("2026-10-20")).toEqual(his);
		await expect(
			(t as Harness).mutation(api.cycles.move, { to: "wants", amountCents: 100 }),
		).rejects.toThrow();
	});

	test("the next cycle starts from what each one has, with nothing moved", async () => {
		const { person, home, move } = await ana(false);
		await move("wants", 5_000);
		const last = await home("2026-10-20");
		at("2026-11-15");
		await person.as.mutation(api.cycles.ensureOpen, {});
		const next = await home("2026-11-15");
		expect(next.assigned).toMatchObject({
			needsCents: last.needsCents,
			wantsCents: last.wantsCents,
		});
	});
});
