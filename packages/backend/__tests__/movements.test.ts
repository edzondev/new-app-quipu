// The functions the phone uses: saving several at once, undoing, moving between envelopes, and
// changing the reparto or the payday.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { NEED_PLUS } from "../shared/messages";
import { DAY, type Harness, harness, onboardUser, subscribe, TODAY } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

// onboardUser: S/ 500 at 60/20/20, so S/ 300, S/ 100 and S/ 100. Cycle from 20 Oct to 14 Nov.

async function ana() {
	const t = harness();
	const { as, userId } = await onboardUser(t, "ana@correo.com", "Ana");
	const home = (today = TODAY) => as.query(api.balances.getHome, { today });
	const rows = async (today = TODAY) => (await as.query(api.transactions.list, { today })).rows;
	return { t, as, userId, home, rows };
}

const scheduled = (t: Harness) =>
	t.run((ctx) => ctx.db.system.query("_scheduled_functions").take(50));

const taxi = {
	kind: "expense" as const,
	amountCents: 1_200,
	envelope: "needs" as const,
	note: "Taxi",
};

describe("addMovements", () => {
	test("saves all of them, each in its envelope, and gives their ids, the incomes first", async () => {
		const { as, home, rows } = await ana();
		const ids = await as.mutation(api.transactions.addMovements, {
			movements: [
				taxi,
				{ kind: "expense", amountCents: 800, envelope: "wants", note: "Café" },
				{ kind: "saving", amountCents: 500 },
				{ kind: "income", amountCents: 10_000, note: "Sueldo" },
			],
		});
		expect(await home()).toMatchObject({
			needsCents: 30_000 - 1_200 + 6_000,
			wantsCents: 10_000 - 800 + 2_000,
			savingsCents: 10_000 - 500 + 2_000,
		});
		const saved = await rows();
		expect(ids.map((id) => saved.find((row) => row.id === id)?.amountCents)).toEqual([
			10_000, 1_200, 800, 500,
		]);
	});

	test("a saving can come out of an income said after it, and both can be undone", async () => {
		const { as, home } = await ana();
		const before = await home();
		const ids = await as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "saving", amountCents: 11_000 },
				{ kind: "income", amountCents: 10_000 },
			],
		});
		expect((await home()).savingsCents).toBe(10_000 + 2_000 - 11_000);
		await as.mutation(api.transactions.deleteMovements, { ids });
		expect(await home()).toEqual(before);
	});

	test("each movement counts for the limit of 60 a minute", async () => {
		const { as, rows } = await ana();
		const movements = Array.from({ length: 20 }, () => taxi);
		vi.advanceTimersByTime(61_000);
		for (let i = 0; i < 3; i++) await as.mutation(api.transactions.addMovements, { movements });
		const before = await rows();
		await expect(as.mutation(api.transactions.addMovements, { movements: [taxi] })).rejects.toThrow(
			/Vas muy rápido/,
		);
		expect(await rows()).toEqual(before);
	});

	test.each([
		["zero", 0],
		["a negative", -100],
		["NaN", Number.NaN],
		["half a céntimo", 1.5],
		["over the maximum", 100_000_001],
	])("%s saves none of them and schedules nothing", async (_, amountCents) => {
		const { t, as, home, rows } = await ana();
		const before = { home: await home(), rows: await rows() };
		await expect(
			as.mutation(api.transactions.addMovements, {
				movements: [taxi, { ...taxi, note: "Café", amountCents }],
			}),
		).rejects.toThrow();
		expect({ home: await home(), rows: await rows() }).toEqual(before);
		expect(await scheduled(t)).toEqual([]);
	});

	test("a movement without an amount is rejected, here and in addExpense", async () => {
		const { t, as, rows } = await ana();
		const missing = { envelope: "needs", note: "Taxi", amountCents: null };
		await expect(
			// @ts-expect-error: an incomplete movement has a null amount, and the type already forbids it.
			as.mutation(api.transactions.addExpense, missing),
		).rejects.toThrow();
		await expect(
			as.mutation(api.transactions.addMovements, {
				// @ts-expect-error: the same.
				movements: [{ kind: "expense", ...missing }],
			}),
		).rejects.toThrow();
		expect(await rows()).toHaveLength(1);
		expect(await scheduled(t)).toEqual([]);
	});

	test("two savings that together pass what Ahorro has save none", async () => {
		const { as, home } = await ana();
		const saving = { kind: "saving" as const, amountCents: 6_000 };
		await expect(
			as.mutation(api.transactions.addMovements, { movements: [saving, saving] }),
		).rejects.toThrow("Solo tienes S/ 40.00");
		expect((await home()).savingsCents).toBe(10_000);
	});

	test("takes from 1 to 20 movements", async () => {
		const { as, rows } = await ana();
		for (const movements of [[], Array.from({ length: 21 }, () => taxi)])
			await expect(as.mutation(api.transactions.addMovements, { movements })).rejects.toThrow();
		expect(await rows()).toHaveLength(1);
	});

	test("the date can be any day of the open cycle up to today, and no other", async () => {
		const { as, rows } = await ana();
		vi.advanceTimersByTime(3 * DAY);
		for (const date of ["2026-10-19", "2026-10-24", "2026-11-20", "ayer", ""])
			await expect(
				as.mutation(api.transactions.addMovements, { movements: [{ ...taxi, date }] }),
			).rejects.toThrow();
		await as.mutation(api.transactions.addMovements, { movements: [{ ...taxi, date: TODAY }] });
		expect((await rows("2026-10-23")).map((row) => row.date)).toEqual([TODAY, TODAY]);
	});

	test("a saving cannot go to another person's goal", async () => {
		const { t, as } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		await luis.as.mutation(api.goals.add, { name: "Viaje", targetCents: 5_000 });
		const [goal] = (await luis.as.query(api.goals.list, {})).goals;
		await expect(
			as.mutation(api.transactions.addMovements, {
				movements: [{ kind: "saving", amountCents: 100, goalId: goal?.id }],
			}),
		).rejects.toThrow("No encontramos este dato.");
	});

	test("needs a session", async () => {
		const { t } = await ana();
		await expect(
			t.mutation(api.transactions.addMovements, { movements: [taxi] }),
		).rejects.toThrow();
	});
});

describe("a notice of the bank", () => {
	const fromBank = (as: Awaited<ReturnType<typeof ana>>["as"]) =>
		as.mutation(api.transactions.addMovements, { movements: [taxi], source: "bank" });

	test("is Quipu Plus: on Gratis the server saves nothing", async () => {
		const { as, home, rows } = await ana();
		const before = { home: await home(), rows: await rows() };
		await expect(fromBank(as)).rejects.toThrow(NEED_PLUS);
		expect({ home: await home(), rows: await rows() }).toEqual(before);
		// Noting it by hand stays free.
		await as.mutation(api.transactions.addMovements, { movements: [taxi] });
	});

	test("with Plus is saved, and when Plus ends it is closed again", async () => {
		const { t, as, userId, rows } = await ana();
		await subscribe(t, userId);
		await fromBank(as);
		expect((await rows())[0]).toMatchObject({ note: "Taxi", amountCents: 1_200 });
		await subscribe(t, userId, { status: "canceled" });
		await expect(fromBank(as)).rejects.toThrow(NEED_PLUS);
	});

	test("another person's Plus does not open it", async () => {
		const { t, as } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		await subscribe(t, luis.userId);
		await expect(fromBank(as)).rejects.toThrow(NEED_PLUS);
	});
});

describe("«Deshacer»", () => {
	/** Deletes the newest row and puts it back with what the list said about it, as the phone does. */
	async function deleteAndUndo({ as, rows }: Awaited<ReturnType<typeof ana>>, today = TODAY) {
		const [row] = await rows(today);
		if (!row) throw new Error("Nothing to delete");
		const common = { amountCents: row.amountCents, note: row.note ?? undefined, date: row.date };
		if (row.kind === "income") {
			await as.mutation(api.transactions.deleteIncome, { id: row.id });
			await as.mutation(api.transactions.addMovements, {
				movements: [
					{
						kind: "income",
						...common,
						extra: row.extraType ? { type: row.extraType, toSavings: row.toSavings } : undefined,
						forNextCycle: row.startsOn !== null,
						allocation: row.allocation ?? undefined,
					},
				],
			});
		} else if (row.envelope === "savings") {
			await as.mutation(api.transactions.deleteSaving, { id: row.id });
			await as.mutation(api.transactions.addMovements, {
				movements: [{ kind: "saving", ...common, goalId: row.goalId ?? undefined }],
			});
		} else if (row.envelope) {
			await as.mutation(api.transactions.deleteExpense, { id: row.id });
			await as.mutation(api.transactions.addMovements, {
				movements: [{ kind: "expense", ...common, envelope: row.envelope }],
			});
		}
		return row;
	}

	const everything = async (person: Awaited<ReturnType<typeof ana>>, today = TODAY) => ({
		home: await person.home(today),
		goals: await person.as.query(api.goals.list, {}),
		rows: (await person.rows(today)).map((row) => ({ ...row, id: null })),
	});

	test("an expense of another day comes back to its day", async () => {
		const person = await ana();
		await person.as.mutation(api.transactions.addMovements, { movements: [taxi] });
		vi.advanceTimersByTime(2 * DAY);
		const before = await everything(person, "2026-10-22");
		expect((await deleteAndUndo(person, "2026-10-22")).date).toBe(TODAY);
		expect(await everything(person, "2026-10-22")).toEqual(before);
	});

	test("the latest 5 are by day, also when one of another day came back", async () => {
		const person = await ana();
		await person.as.mutation(api.transactions.addMovements, {
			movements: [{ ...taxi, note: "De ayer" }],
		});
		const [old] = await person.rows();
		if (!old) throw new Error("The expense was not saved");
		vi.advanceTimersByTime(DAY);
		const today = "2026-10-21";
		await person.as.mutation(api.transactions.addMovements, {
			movements: Array.from({ length: 5 }, () => taxi),
		});
		await person.as.mutation(api.transactions.deleteMovements, { ids: [old.id] });
		await person.as.mutation(api.transactions.addMovements, {
			movements: [{ ...taxi, note: "De ayer", date: old.date }],
		});
		const { rows } = await person.as.query(api.transactions.list, { today, limit: 5 });
		expect(rows.map((row) => row.date)).toEqual(Array.from({ length: 5 }, () => today));
	});

	test("a contribution comes back to its goal", async () => {
		const person = await ana();
		await person.as.mutation(api.goals.add, { name: "Viaje", targetCents: 5_000 });
		const [goal] = (await person.as.query(api.goals.list, {})).goals;
		await person.as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "saving", amountCents: 700, goalId: goal?.id }],
		});
		const before = await everything(person);
		await deleteAndUndo(person);
		expect(await everything(person)).toEqual(before);
	});

	test("an income adds what it added the first time, even after changing the reparto", async () => {
		const person = await ana();
		await person.as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "income", amountCents: 10_000, note: "Sueldo" }],
		});
		await person.as.mutation(api.cycles.setSplit, { split: { needs: 10, wants: 10, savings: 80 } });
		const before = await everything(person);
		await deleteAndUndo(person);
		expect(await everything(person)).toEqual(before);
	});

	test("an extra that went whole to Ahorro comes back whole to Ahorro", async () => {
		const person = await ana();
		await person.as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "income", amountCents: 10_000, extra: { type: "bonus", toSavings: true } },
			],
		});
		const before = await everything(person);
		await deleteAndUndo(person);
		expect(await everything(person)).toEqual(before);
	});

	test("an income that came from the cycle before comes back to this one", async () => {
		const person = await ana();
		vi.setSystemTime(new Date("2026-11-13T17:00:00Z"));
		await person.as.mutation(api.transactions.addIncome, { amountCents: 250_000 });
		vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
		await person.as.mutation(api.cycles.ensureOpen, {});
		const before = await everything(person, "2026-11-15");
		expect((await deleteAndUndo(person, "2026-11-15")).date).toBe("2026-11-13");
		expect(await everything(person, "2026-11-15")).toEqual(before);

		// No earlier than that window, and nothing else has an earlier day.
		for (const movement of [
			{ kind: "income" as const, amountCents: 100, date: "2026-11-11" },
			{ ...taxi, date: "2026-11-13" },
		])
			await expect(
				person.as.mutation(api.transactions.addMovements, { movements: [movement] }),
			).rejects.toThrow(/Revisa/);
	});

	test("an income that waits for the next cycle keeps waiting", async () => {
		const person = await ana();
		vi.setSystemTime(new Date("2026-11-13T17:00:00Z"));
		await person.as.mutation(api.transactions.addIncome, { amountCents: 10_000 });
		const before = await everything(person, "2026-11-13");
		expect((await deleteAndUndo(person, "2026-11-13")).startsOn).toBe("2026-11-15");
		expect(await everything(person, "2026-11-13")).toEqual(before);
	});

	test.each([
		["does not add up", { needsCents: 1, wantsCents: 1, savingsCents: 1 }],
		["has a negative part", { needsCents: 10_100, wantsCents: -100, savingsCents: 0 }],
		["has half céntimos", { needsCents: 9_999.5, wantsCents: 0.5, savingsCents: 0 }],
	])("an allocation that %s is rejected", async (_, allocation) => {
		const person = await ana();
		const before = await everything(person);
		await expect(
			person.as.mutation(api.transactions.addMovements, {
				movements: [{ kind: "income", amountCents: 10_000, allocation }],
			}),
		).rejects.toThrow();
		expect(await everything(person)).toEqual(before);
	});
});

describe("deleteMovements", () => {
	test("undoes a whole phrase, also a saving that came out of its income", async () => {
		const { t, as, home, rows } = await ana();
		const before = { home: await home(), rows: await rows() };
		const ids = await as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "income", amountCents: 10_000 },
				taxi,
				// More than Ahorro had before the income.
				{ kind: "saving", amountCents: 11_000 },
			],
		});
		await as.mutation(api.transactions.deleteMovements, { ids });
		expect({ home: await home(), rows: await rows() }).toEqual(before);
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		await t.run(async (ctx) => {
			expect(await ctx.db.query("transactionEmbeddings").take(5)).toEqual([]);
		});
	});

	test("deletes none when one is gone or is another person's", async () => {
		const { t, as, home, rows } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const mine = await as.mutation(api.transactions.addMovements, { movements: [taxi, taxi] });
		const theirs = await luis.as.mutation(api.transactions.addMovements, { movements: [taxi] });
		const before = { home: await home(), rows: await rows() };
		await expect(
			as.mutation(api.transactions.deleteMovements, { ids: [...theirs, ...mine] }),
		).rejects.toThrow("No encontramos este dato.");
		expect({ home: await home(), rows: await rows() }).toEqual(before);
		await as.mutation(api.transactions.deleteMovements, { ids: mine });
		await expect(as.mutation(api.transactions.deleteMovements, { ids: mine })).rejects.toThrow(
			"No encontramos este dato.",
		);
	});

	test("needs a session and something to delete", async () => {
		const { t, as } = await ana();
		const ids = await as.mutation(api.transactions.addMovements, { movements: [taxi] });
		await expect(t.mutation(api.transactions.deleteMovements, { ids })).rejects.toThrow();
		await expect(as.mutation(api.transactions.deleteMovements, { ids: [] })).rejects.toThrow(
			/Revisa/,
		);
	});
});

describe("moving a spend between envelopes", () => {
	test("from Necesidades to Ahorro and back leaves the balances as they were", async () => {
		const { as, home, rows } = await ana();
		const [id] = await as.mutation(api.transactions.addMovements, { movements: [taxi] });
		if (!id) throw new Error("Not saved");
		const before = await home();

		const edit = { id, amountCents: 1_200, note: "Taxi" };
		await as.mutation(api.transactions.updateExpense, { ...edit, envelope: "savings" });
		expect(await home()).toMatchObject({ needsCents: 30_000, savingsCents: 8_800 });
		expect((await rows())[0]).toMatchObject({ id, kind: "saving", envelope: "savings" });
		expect((await as.query(api.goals.list, {})).freeCents).toBe(1_200);

		await as.mutation(api.transactions.updateExpense, { ...edit, envelope: "needs" });
		expect(await home()).toEqual(before);
		expect((await rows())[0]).toMatchObject({ id, kind: "expense", envelope: "needs" });
	});

	test("to Ahorro it cannot take more than Ahorro has, and nothing changes", async () => {
		const { as, home, rows } = await ana();
		const [id] = await as.mutation(api.transactions.addMovements, {
			movements: [{ ...taxi, amountCents: 10_001 }],
		});
		if (!id) throw new Error("Not saved");
		const before = { home: await home(), rows: await rows() };
		await expect(
			as.mutation(api.transactions.updateExpense, { id, amountCents: 10_001, envelope: "savings" }),
		).rejects.toThrow("Solo tienes S/ 100.00 para este ahorro. Baja el monto.");
		expect({ home: await home(), rows: await rows() }).toEqual(before);
	});

	test("editing a contribution in Ahorro keeps it in its goal", async () => {
		const { as } = await ana();
		await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5_000 });
		const goalId = (await as.query(api.goals.list, {})).goals[0]?.id;
		const [id] = await as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "saving", amountCents: 700, goalId }],
		});
		if (!id) throw new Error("Not saved");
		await as.mutation(api.transactions.updateExpense, {
			id,
			amountCents: 900,
			envelope: "savings",
		});
		expect((await as.query(api.goals.list, {})).goals[0]?.savedCents).toBe(900);
	});

	test("an income is not a spend, and another person's movement is not found", async () => {
		const { t, as, rows } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const [income] = await rows();
		if (!income) throw new Error("No income");
		const edit = { id: income.id, amountCents: 100, envelope: "savings" as const };
		for (const person of [as, luis.as])
			await expect(person.mutation(api.transactions.updateExpense, edit)).rejects.toThrow(
				"No encontramos este dato.",
			);
	});
});

describe("the reparto", () => {
	test("a new one is for the incomes from then on, and the next cycle keeps it", async () => {
		const { as, home } = await ana();
		const before = await home();
		await as.mutation(api.cycles.setSplit, { split: { needs: 10, wants: 20, savings: 70 } });
		expect(await home()).toEqual({ ...before, split: { needs: 10, wants: 20, savings: 70 } });

		await as.mutation(api.transactions.addIncome, { amountCents: 1_000 });
		expect(await home()).toMatchObject({
			needsCents: before.needsCents + 100,
			wantsCents: before.wantsCents + 200,
			savingsCents: before.savingsCents + 700,
		});
		vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
		await as.mutation(api.cycles.ensureOpen, {});
		expect((await home("2026-11-15")).split).toEqual({ needs: 10, wants: 20, savings: 70 });
	});

	test("after it, correcting the amount of an old income keeps how it was split", async () => {
		const { as, home, rows } = await ana();
		await as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "income", amountCents: 50_000 }],
		});
		const [income] = await rows();
		if (!income) throw new Error("The income was not saved");
		// All of its Ahorro is already set aside.
		await as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "saving", amountCents: 20_000 }],
		});
		await as.mutation(api.cycles.setSplit, { split: { needs: 80, wants: 15, savings: 5 } });
		const before = await home();
		await as.mutation(api.transactions.updateIncome, { id: income.id, amountCents: 51_000 });
		expect(await home()).toMatchObject({
			needsCents: before.needsCents + 600,
			wantsCents: before.wantsCents + 200,
			savingsCents: before.savingsCents + 200,
		});
	});

	test("after it, correcting only the concept of an old income moves no money", async () => {
		const { as, home, rows } = await ana();
		const [income] = await rows();
		if (!income) throw new Error("No income");
		await as.mutation(api.cycles.setSplit, { split: { needs: 10, wants: 20, savings: 70 } });
		const before = await home();
		await as.mutation(api.transactions.updateIncome, {
			id: income.id,
			amountCents: income.amountCents,
			note: "Sueldo",
		});
		expect(await home()).toEqual(before);
		expect((await rows())[0]?.note).toBe("Sueldo");
	});

	test.each([
		{ needs: 50, wants: 30, savings: 30 },
		{ needs: 110, wants: -10, savings: 0 },
		{ needs: Number.NaN, wants: 50, savings: 50 },
	])("%o is rejected", async (split) => {
		const { as, home } = await ana();
		await expect(as.mutation(api.cycles.setSplit, { split })).rejects.toThrow(/Revisa/);
		expect((await home()).split).toEqual({ needs: 60, wants: 20, savings: 20 });
	});

	test("needs a session, and changes only the person's own", async () => {
		const { t, as } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const split = { needs: 10, wants: 20, savings: 70 };
		await expect(t.mutation(api.cycles.setSplit, { split })).rejects.toThrow();
		await as.mutation(api.cycles.setSplit, { split });
		expect((await luis.as.query(api.balances.getHome, { today: TODAY })).split.needs).toBe(60);
	});
});

describe("the payday", () => {
	test("a new one leaves the open cycle as it is and the next one ends the day before it", async () => {
		const { as, home } = await ana();
		const before = await home();
		await as.mutation(api.profiles.setPayday, { day: 28 });
		expect(await home()).toEqual(before);
		expect((await as.query(api.profiles.myProfile, {}))?.plan).toMatchObject({
			cadence: "monthly",
			cycleStartDay: 28,
			incomeCents: 150_000,
		});

		// From 15 to 27 Nov there are fewer than 15 days: they join the cycle of 28 Nov.
		vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
		await as.mutation(api.cycles.ensureOpen, {});
		expect(await home("2026-11-15")).toMatchObject({
			startDate: "2026-11-15",
			endDate: "2026-12-27",
		});
	});

	test.each([0, 32, 1.5, -1, Number.NaN])("day %d is rejected", async (day) => {
		const { as } = await ana();
		await expect(as.mutation(api.profiles.setPayday, { day })).rejects.toThrow(/Revisa/);
		expect((await as.query(api.profiles.myProfile, {}))?.plan?.cycleStartDay).toBe(15);
	});

	test("needs a session", async () => {
		const { t } = await ana();
		await expect(t.mutation(api.profiles.setPayday, { day: 28 })).rejects.toThrow();
	});
});
