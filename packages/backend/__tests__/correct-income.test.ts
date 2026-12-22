// Correcting an income splits it again from zero with the reparto of today: the envelopes end as if
// it had been noted right the first time. Here are the ways a person can try to break that.
import { ConvexError } from "convex/values";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Doc, Id } from "../convex/_generated/dataModel";
import { getLimaDate, splitIncome } from "../shared/format";
import { DAY, type Harness, harness, onboardUser } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

const BAD_INPUT = "Revisa los datos e inténtalo otra vez.";
const NOT_FOUND = "No encontramos este dato.";
const ALREADY_SAVED = "Ya usaste parte de este ingreso en tu ahorro.";
const MAX_CENTS = 100_000_000;

type Split = { needs: number; wants: number; savings: number };
type Extra = { type: "bonus"; toSavings: boolean };

const goTo = (day: string) => vi.setSystemTime(new Date(`${day}T17:00:00Z`));

/** onboardUser: S/ 500 at 60/20/20, so S/ 300, S/ 100 and S/ 100. Cycle from 20 Oct to 14 Nov. */
async function person(t: Harness, email: string, name: string) {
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
	const spend = (amountCents: number, envelope: "needs" | "wants" = "needs") =>
		as.mutation(api.transactions.addExpense, { amountCents, envelope });
	const save = (amountCents: number, goalId?: Id<"goals">) =>
		as.mutation(api.transactions.addSaving, { amountCents, goalId });
	return { t, as, userId, home, rows, row, note, correct, setSplit, spend, save };
}

type Person = Awaited<ReturnType<typeof person>>;
const ana = () => person(harness(), "ana@correo.com", "Ana");

/** Everything the server keeps of a person: their cycles, their movements and their goals. */
function stored({ t, userId }: Person) {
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
async function expectItAddsUp(who: Person) {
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

/** What was refused left everything as it was. */
async function expectRefused(who: Person, change: () => Promise<unknown>, message: string) {
	const before = await stored(who);
	await expect(change()).rejects.toThrow(message);
	expect(await stored(who)).toEqual(before);
}

describe("a typo and its correction", () => {
	test("S/ 100 → S/ 0.01 → S/ 100 is back in the three envelopes", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		const before = await who.home();
		await who.correct(id, 1);
		expect((await who.row(id))?.allocation).toEqual({
			needsCents: 1,
			wantsCents: 0,
			savingsCents: 0,
		});
		await expectItAddsUp(who);
		await who.correct(id, 10_000);
		expect(await who.home()).toEqual(before);
		expect((await who.row(id))?.allocation).toEqual({
			needsCents: 6_000,
			wantsCents: 2_000,
			savingsCents: 2_000,
		});
		await expectItAddsUp(who);
	});

	const SPLITS: Split[] = [
		{ needs: 50, wants: 30, savings: 20 },
		{ needs: 33, wants: 33, savings: 34 },
		{ needs: 95, wants: 0, savings: 5 },
		{ needs: 0, wants: 95, savings: 5 },
		{ needs: 0, wants: 0, savings: 100 },
		{ needs: 100, wants: 0, savings: 0 },
		{ needs: 1, wants: 98, savings: 1 },
	];
	const AMOUNTS = [1, 2, 3, 4, 5, 7, 19, 99, 101, 333, 9_999, 250_050, 12_345_677, MAX_CENTS];

	test.each(SPLITS)("with %o, any typo ends as if it had been noted right", async (split) => {
		const who = await ana();
		await who.setSplit(split);
		const id = await who.note(77_777);
		for (const amount of AMOUNTS) {
			// The clock moves so the 60 writes a minute are not what is tested.
			vi.setSystemTime(Date.now() + 60_000);
			await who.correct(id, amount);
			expect((await who.row(id))?.allocation).toEqual(splitIncome(amount, split));
			await expectItAddsUp(who);
		}

		const right = await ana();
		await right.setSplit(split);
		await right.note(MAX_CENTS);
		expect(await who.home()).toEqual(await right.home());
	});

	test("fifty corrections in a row leave no trace", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		const before = await who.home();
		for (let i = 1; i <= 50; i++) await who.correct(id, i * 7);
		await who.correct(id, 10_000);
		expect(await who.home()).toEqual(before);
		await expectItAddsUp(who);
	});

	test("the S/ 500 of Primeros pasos can be corrected too", async () => {
		const who = await ana();
		const [first] = await who.rows();
		if (!first) throw new Error("No income");
		const before = await who.home();
		await who.correct(first.id, 5);
		await who.correct(first.id, 50_000);
		expect(await who.home()).toEqual(before);
	});

	test("correcting one income does not touch another of the same amount", async () => {
		const who = await ana();
		const wrong = await who.note(10_000);
		const other = await who.note(10_000);
		const before = await who.row(other);
		await who.correct(wrong, 3_333);
		expect(await who.row(other)).toEqual(before);
		await expectItAddsUp(who);
	});

	test("deleting it afterwards leaves the envelopes as before it was noted", async () => {
		const who = await ana();
		const before = await who.home();
		const id = await who.note(10_000);
		await who.correct(id, 1);
		await who.correct(id, 98_765);
		await who.as.mutation(api.transactions.deleteMovements, { ids: [id] });
		expect(await who.home()).toEqual(before);
	});
});

describe("after changing Sobres in Ajustes", () => {
	const TODAY_SPLIT = { needs: 10, wants: 20, savings: 70 };

	test("the corrected amount is split with the percentages of today", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.setSplit(TODAY_SPLIT);
		await who.correct(id, 20_000);
		expect(await who.home()).toMatchObject({
			needsCents: 30_000 + 2_000,
			wantsCents: 10_000 + 4_000,
			savingsCents: 10_000 + 14_000,
		});
		await expectItAddsUp(who);
	});

	test("changing them ten times, only the last ones count", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		for (let needs = 0; needs < 100; needs += 10) {
			await who.setSplit({ needs, wants: 90 - needs, savings: 10 });
			await who.correct(id, 10_001 + needs);
		}
		expect((await who.row(id))?.allocation).toEqual(
			splitIncome(10_091, { needs: 90, wants: 0, savings: 10 }),
		);
		await expectItAddsUp(who);
	});

	test("an income deleted and brought back is corrected with the percentages of today", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.setSplit(TODAY_SPLIT);
		const old = await who.row(id);
		await who.as.mutation(api.transactions.deleteMovements, { ids: [id] });
		const [back] = await who.as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "income", amountCents: 10_000, allocation: old?.allocation ?? undefined },
			],
		});
		if (!back) throw new Error("It did not come back");
		expect((await who.row(back))?.allocation).toEqual(old?.allocation);
		await who.correct(back, 20_000);
		expect((await who.row(back))?.allocation).toEqual(splitIncome(20_000, TODAY_SPLIT));
		await expectItAddsUp(who);
	});
});

describe("an Extra", () => {
	test("for the envelopes is split again like any income", async () => {
		const who = await ana();
		const id = await who.note(10_000, { type: "bonus", toSavings: false });
		const before = await who.home();
		await who.correct(id, 1);
		await who.correct(id, 10_000);
		expect(await who.home()).toEqual(before);
	});

	test("straight to Ahorro stays whole in Ahorro, whatever the percentages", async () => {
		const who = await ana();
		const id = await who.note(10_000, { type: "bonus", toSavings: true });
		const before = await who.home();
		await who.setSplit({ needs: 100, wants: 0, savings: 0 });
		await who.correct(id, 1);
		await who.correct(id, 30_000);
		expect(await who.home()).toMatchObject({
			needsCents: before.needsCents,
			wantsCents: before.wantsCents,
			savingsCents: before.savingsCents + 20_000,
		});
		await expectItAddsUp(who);
	});
});

describe("an income that waits for the next cycle", () => {
	test("corrected, today does not move and the next cycle starts with it right", async () => {
		const who = await ana();
		goTo("2026-11-13");
		const before = await who.home();
		const id = await who.note(100_000);
		await who.correct(id, 1);
		await who.correct(id, 200_000);
		expect(await who.home()).toEqual(before);

		goTo("2026-11-15");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect(await who.home()).toMatchObject({
			needsCents: 30_000 + 120_000,
			wantsCents: 10_000 + 40_000,
			savingsCents: 40_000,
		});
		await expectItAddsUp(who);
	});

	test("corrected again once its cycle started, it is still right", async () => {
		const who = await ana();
		goTo("2026-11-13");
		const id = await who.note(100_000);
		goTo("2026-11-15");
		await who.as.mutation(api.cycles.ensureOpen, {});
		const before = await who.home();
		await who.correct(id, 1);
		await expectItAddsUp(who);
		await who.correct(id, 100_000);
		expect(await who.home()).toEqual(before);
	});

	test("with all of today's Ahorro set aside it can still be corrected", async () => {
		const who = await ana();
		goTo("2026-11-13");
		await who.save(10_000);
		const id = await who.note(100_000);
		await who.correct(id, 1);
		expect((await who.home()).savingsCents).toBe(0);
		await expectItAddsUp(who);
	});
});

describe("an income that was already used", () => {
	test("spent whole, correcting it down leaves Necesidades below zero and back up is the same", async () => {
		const who = await ana();
		const id = await who.note(100_000);
		await who.spend(90_000);
		await who.spend(30_000, "wants");
		const before = await who.home();
		await who.correct(id, 100);
		expect(await who.home()).toMatchObject({
			needsCents: 30_000 + 60 - 90_000,
			wantsCents: 10_000 + 20 - 30_000,
			leftCents: 0,
		});
		await expectItAddsUp(who);
		await who.correct(id, 100_000);
		expect(await who.home()).toEqual(before);
	});

	test("moved between envelopes, what was moved stays moved", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.as.mutation(api.cycles.move, { to: "wants", amountCents: 36_000 });
		const before = await who.home();
		await who.correct(id, 1);
		await expectItAddsUp(who);
		await who.correct(id, 10_000);
		expect(await who.home()).toEqual(before);
	});

	test("set aside, it is refused and nothing changes until the saving goes down", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.save(12_000);
		await expectRefused(who, () => who.correct(id, 9_999), ALREADY_SAVED);
		const saving = (await who.rows()).find(({ envelope }) => envelope === "savings");
		if (!saving) throw new Error("No saving");
		await who.as.mutation(api.transactions.updateSaving, { id: saving.id, amountCents: 11_999 });
		await who.correct(id, 9_999);
		expect((await who.home()).savingsCents).toBe(0);
		await expectItAddsUp(who);
	});

	test("set aside, and with less for Ahorro today, a higher amount is refused too", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.save(12_000);
		await who.setSplit({ needs: 80, wants: 15, savings: 5 });
		await expectRefused(who, () => who.correct(id, 10_100), ALREADY_SAVED);
		// S/ 400 at 5 % gives Ahorro the same S/ 20 it had.
		await who.correct(id, 40_000);
		expect((await who.home()).savingsCents).toBe(0);
		await expectItAddsUp(who);
	});

	test("in a goal that was deleted to spend it, no money appears twice", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await who.as.mutation(api.goals.add, { name: "Viaje", targetCents: 50_000 });
		const [goal] = (await who.as.query(api.goals.list, {})).goals;
		if (!goal) throw new Error("No goal");
		await who.save(12_000, goal.id);
		await who.as.mutation(api.goals.remove, { id: goal.id, to: "wants" });
		await expectItAddsUp(who);
		await expectRefused(who, () => who.correct(id, 5_000), ALREADY_SAVED);
		await who.correct(id, 20_000);
		await expectItAddsUp(who);
	});
});

describe("what cannot be corrected", () => {
	test.each([
		[0, BAD_INPUT],
		[-1, BAD_INPUT],
		[-10_000, BAD_INPUT],
		[0.5, BAD_INPUT],
		[10_000.01, BAD_INPUT],
		[Number.NaN, BAD_INPUT],
		[Infinity, BAD_INPUT],
		[MAX_CENTS + 1, "El monto máximo es S/ 1 000 000"],
	])("%d cents is refused and nothing changes", async (amountCents, message) => {
		const who = await ana();
		const id = await who.note(10_000);
		await expectRefused(who, () => who.correct(id, amountCents), message);
	});

	test("a concept of 41 letters is refused, also when the amount is right", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await expectRefused(who, () => who.correct(id, 20_000, "a".repeat(41)), BAD_INPUT);
	});

	test("another person's income is not found, and theirs does not move", async () => {
		const who = await ana();
		const luis = await person(who.t, "luis@correo.com", "Luis");
		const id = await who.note(10_000);
		const before = await stored(luis);
		await expectRefused(who, () => luis.correct(id, 1), NOT_FOUND);
		expect(await stored(luis)).toEqual(before);
		await expect(
			who.t.mutation(api.transactions.updateIncome, { id, amountCents: 1 }),
		).rejects.toThrow();
	});

	test("a spend, a saving or a deleted income is not an income", async () => {
		const who = await ana();
		const income = await who.note(10_000);
		await who.spend(100);
		await who.save(100);
		const others = (await who.rows()).filter(({ kind }) => kind !== "income");
		expect(others).toHaveLength(2);
		await who.as.mutation(api.transactions.deleteMovements, { ids: [income] });
		for (const id of [income, ...others.map((row) => row.id)])
			await expectRefused(who, () => who.correct(id, 1), NOT_FOUND);
	});

	test("the sheet left open until the next cycle does not touch the closed one", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		goTo("2026-11-15");
		await expectRefused(who, () => who.correct(id, 1), "No encontramos tu ciclo abierto.");
		await who.as.mutation(api.cycles.ensureOpen, {});
		await expectRefused(who, () => who.correct(id, 1), NOT_FOUND);
		await expectItAddsUp(who);
	});
});

describe("two things at once", () => {
	test("touching «Guardar» twice counts once", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await Promise.all([who.correct(id, 20_000), who.correct(id, 20_000)]);
		expect(await who.home()).toMatchObject({
			needsCents: 30_000 + 12_000,
			wantsCents: 10_000 + 4_000,
			savingsCents: 10_000 + 4_000,
		});
		await expectItAddsUp(who);
	});

	test("two phones with another amount: one of them stays, whole", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await Promise.all([who.correct(id, 1), who.correct(id, 33_333), who.spend(500)]);
		expect([1, 33_333]).toContain((await who.row(id))?.amountCents);
		await expectItAddsUp(who);
	});

	test("deleting it while it is corrected leaves no money without a movement", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await Promise.allSettled([
			who.correct(id, 20_000),
			who.as.mutation(api.transactions.deleteMovements, { ids: [id] }),
			who.correct(id, 30_000),
		]);
		expect(await who.row(id)).toBeUndefined();
		await expectItAddsUp(who);
	});
});

describe("the reparto adds up to exactly 100 %", () => {
	test.each([
		{ needs: 50, wants: 30, savings: 20.004 },
		{ needs: 50, wants: 30, savings: 19.996 },
		{ needs: 50, wants: 30, savings: 19 },
		{ needs: 50, wants: 30, savings: 21 },
		{ needs: 101, wants: 0, savings: -1 },
		{ needs: 33.3, wants: 33.3, savings: 33.4 },
		{ needs: 0, wants: 0, savings: 0 },
		{ needs: Infinity, wants: 0, savings: 0 },
	])("%o is refused and the one before stays", async (split) => {
		const who = await ana();
		await expectRefused(who, () => who.setSplit(split), BAD_INPUT);
	});
});

/** The same numbers for the same seed, so a failure can be repeated (mulberry32). */
function dice(seed: number) {
	let state = seed;
	return (max: number) => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) % max;
	};
}

/** Someone who touches everything, in any order, for four months. */
describe("anything, in any order", () => {
	const SEEDS = Array.from({ length: 12 }, (_, index) => index + 1);

	test.each(SEEDS)("person %d: every cent is accounted for after each step", async (seed) => {
		const roll = dice(seed);
		const who = await ana();
		const luis = await person(who.t, "luis@correo.com", "Luis");
		const luisBefore = await stored(luis);
		const amount = () => [roll(9) + 1, roll(1_000) + 1, roll(300_000) + 1][roll(3)] ?? 1;
		let corrected = 0;
		let refused = 0;

		for (let step = 0; step < 120; step++) {
			vi.setSystemTime(Date.now() + roll(2 * DAY) + 60_000);
			await who.as.mutation(api.cycles.ensureOpen, {});
			const rows = await who.rows();
			const pick = rows[roll(Math.max(1, rows.length))];
			const income = rows.filter(({ kind }) => kind === "income")[roll(3)];
			const { goals } = await who.as.query(api.goals.list, {});
			const goal = goals[roll(Math.max(1, goals.length))];
			const before = await stored(who);

			const actions: (() => Promise<unknown>)[] = [
				() => who.note(amount(), undefined, roll(2) === 0),
				() => who.note(amount(), { type: "bonus", toSavings: roll(2) === 0 }),
				() => who.spend(amount(), roll(2) === 0 ? "needs" : "wants"),
				() => who.save(amount(), roll(2) === 0 ? goal?.id : undefined),
				async () => {
					const needs = roll(101);
					const wants = roll(101 - needs);
					await who.setSplit({ needs, wants, savings: 100 - needs - wants });
				},
				() =>
					who.as.mutation(api.cycles.move, {
						to: roll(2) === 0 ? "needs" : "wants",
						amountCents: amount(),
					}),
				() => who.as.mutation(api.profiles.setPayday, { day: roll(31) + 1 }),
				() => who.as.mutation(api.goals.add, { name: "Meta", targetCents: 10_000 }),
				async () => {
					if (goal)
						await who.as.mutation(api.goals.remove, {
							id: goal.id,
							to: roll(2) === 0 ? "wants" : "savings",
						});
				},
				async () => {
					if (goal) await who.as.mutation(api.goals.fund, { id: goal.id, amountCents: amount() });
				},
				async () => {
					if (pick) await who.as.mutation(api.transactions.deleteMovements, { ids: [pick.id] });
				},
				async () => {
					if (pick?.envelope)
						await who.as.mutation(api.transactions.updateExpense, {
							id: pick.id,
							amountCents: amount(),
							envelope: (["needs", "wants", "savings"] as const)[roll(3)] ?? "needs",
						});
				},
			];
			// Half of the steps correct an income: that is what is tested here.
			const action = roll(2) === 0 ? undefined : actions[roll(actions.length)];
			const amountCents = amount();
			try {
				if (action) await action();
				else if (income) {
					await who.correct(income.id, amountCents);
					if (amountCents !== income.amountCents) {
						corrected++;
						expect((await who.row(income.id))?.allocation).toEqual(
							income.toSavings
								? { needsCents: 0, wantsCents: 0, savingsCents: amountCents }
								: splitIncome(amountCents, (await who.home()).split),
						);
					}
				}
			} catch (caught) {
				// Only a refusal Quipu words itself, and it changes nothing.
				if (!(caught instanceof ConvexError)) throw caught;
				refused++;
				expect(await stored(who)).toEqual(before);
			}
			await expectItAddsUp(who);
		}
		// The person did reach both: corrections that were saved and changes that were refused.
		expect(corrected).toBeGreaterThan(0);
		expect(refused).toBeGreaterThan(0);
		expect(await stored(luis)).toEqual(luisBefore);
	});
});
