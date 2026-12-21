import { getLimaDate, splitIncome } from "../shared/format";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { type Harness, harness, signIn } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

const SPLIT = { needs: 50, wants: 30, savings: 20 };
const SPLIT_40 = { needs: 40, wants: 40, savings: 20 };

const onboard = {
	cadence: "monthly" as const,
	cycleStartDay: 1,
	todayCents: 50_000,
	incomeCents: 150_000,
	split: SPLIT,
};

async function anaOnOct20(t: Harness) {
	const ana = await signIn(t, "ana@correo.com", "Ana");
	vi.useFakeTimers({ now: new Date("2026-10-20T17:00:00.000Z") });
	await ana.mutation(api.profiles.completeOnboarding, { ...onboard, name: "Ana" });
	return ana;
}

async function expenseId(t: Harness) {
	return t.run(async (ctx) => {
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		const rows = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.take(20);
		const expense = rows.find((row) => row.kind === "expense");
		if (!expense) throw new Error("missing expense");
		return expense._id;
	});
}

async function incomeId(t: Harness, amountCents: number) {
	return t.run(async (ctx) => {
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		const rows = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.take(20);
		const income = rows.find((row) => row.kind === "income" && row.amountCents === amountCents);
		if (!income) throw new Error("missing income");
		return income._id;
	});
}

test("whitespace-only note stores the expense without note", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 5_000,
		envelope: "needs",
		note: "   ",
	});
	const row = await t.run(async (ctx) => {
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		const rows = await ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))
			.take(20);
		return rows.find((r) => r.kind === "expense");
	});
	expect(row).toMatchObject({ kind: "expense", amountCents: 5_000, envelope: "needs" });
	expect(row?.note).toBeUndefined();
});

test("edit expense S/ 50 Needs → S/ 80 Wants restores Needs and lowers Wants", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 5_000,
		envelope: "needs",
	});
	const id = await expenseId(t);
	await ana.mutation(api.transactions.updateExpense, {
		id,
		amountCents: 8_000,
		envelope: "wants",
	});
	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances.needsCents).toBe(25_000);
	expect(balances.wantsCents).toBe(7_000);
});

test("delete expense returns the amount to its envelope", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 5_000,
		envelope: "needs",
	});
	const id = await expenseId(t);
	await ana.mutation(api.transactions.deleteExpense, { id });
	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances.needsCents).toBe(25_000);
});

test("Luis cannot edit or delete Ana's expense", async () => {
	const t = harness();
	// Before Ana, who moves the clock back to October: the limits for everyone need time to go forward.
	const luis = await signIn(t, "luis@correo.com", "Luis");
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 5_000,
		envelope: "needs",
	});
	const id = await expenseId(t);

	await luis.mutation(api.profiles.completeOnboarding, { ...onboard, name: "Luis" });

	await expect(
		luis.mutation(api.transactions.updateExpense, {
			id,
			amountCents: 1_000,
			envelope: "needs",
		}),
	).rejects.toThrow("No encontramos este dato.");
	await expect(luis.mutation(api.transactions.deleteExpense, { id })).rejects.toThrow(
		"No encontramos este dato.",
	);

	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances.needsCents).toBe(20_000);
});

test("income S/ 100 splits 50/30/20; deleting it reverts the stored allocation after a split change", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 10_000,
	});
	const afterAdd = await ana.query(api.balances.getHome, { today: getLimaDate() });
	const share = splitIncome(10_000, SPLIT);
	expect(afterAdd).toMatchObject({
		needsCents: 25_000 + share.needsCents,
		wantsCents: 15_000 + share.wantsCents,
		savingsCents: 10_000 + share.savingsCents,
	});

	const id = await incomeId(t, 10_000);
	await t.run(async (ctx) => {
		const cycle = (await ctx.db.query("cycles").take(1))[0];
		await ctx.db.patch("cycles", cycle._id, { split: SPLIT_40 });
	});

	await ana.mutation(api.transactions.deleteIncome, { id });
	const afterDelete = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(afterDelete).toMatchObject({
		needsCents: 25_000,
		wantsCents: 15_000,
		savingsCents: 10_000,
	});
});

test("updateIncome S/ 100 → S/ 200 updates envelopes to the new split", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 10_000,
	});
	const id = await incomeId(t, 10_000);
	await ana.mutation(api.transactions.updateIncome, {
		id,
		amountCents: 20_000,
	});
	const share = splitIncome(20_000, SPLIT);
	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances).toMatchObject({
		needsCents: 25_000 + share.needsCents,
		wantsCents: 15_000 + share.wantsCents,
		savingsCents: 10_000 + share.savingsCents,
	});
});

test("updateIncome S/ 100 → S/ 200 after saving S/ 120 still covers the old Ahorro share", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 10_000,
	});
	const id = await incomeId(t, 10_000);
	await ana.mutation(api.goals.add, { name: "Viaje", targetCents: 15000 });
	const [goal] = (await ana.query(api.goals.list, {})).goals;
	await ana.mutation(api.transactions.addSaving, {
		goalId: goal.id,

		amountCents: 12_000,
	});
	await ana.mutation(api.transactions.updateIncome, {
		id,
		amountCents: 20_000,
	});
	const share = splitIncome(20_000, SPLIT);
	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances).toMatchObject({
		needsCents: 25_000 + share.needsCents,
		wantsCents: 15_000 + share.wantsCents,
		savingsCents: 10_000 + share.savingsCents - 12_000,
	});
});

test("updateIncome S/ 100 → S/ 50 fails after saving S/ 120 from that income's Ahorro", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 10_000,
	});
	const id = await incomeId(t, 10_000);
	await ana.mutation(api.goals.add, { name: "Viaje", targetCents: 15000 });
	const [goal] = (await ana.query(api.goals.list, {})).goals;
	await ana.mutation(api.transactions.addSaving, {
		goalId: goal.id,

		amountCents: 12_000,
	});
	await expect(
		ana.mutation(api.transactions.updateIncome, {
			id,
			amountCents: 5_000,
		}),
	).rejects.toThrow("Ya usaste parte de este ingreso en tu ahorro.");
});

test("a saving without a goal is free savings: Ahorro goes down and goals.list counts it as free", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addSaving, { amountCents: 2_500, note: "Alcancía" });

	const balances = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(balances.savingsCents).toBe(10_000 - 2_500);
	expect(await ana.query(api.goals.list, {})).toEqual({ freeCents: 2_500, goals: [] });
	const { rows } = await ana.query(api.transactions.list, { today: getLimaDate() });
	expect(rows[0]).toMatchObject({
		kind: "saving",
		amountCents: 2_500,
		envelope: "savings",
		goalId: null,
		note: "Alcancía",
	});
});

test("list returns the open cycle newest first and leaves out the other cycle", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 1_000,
		envelope: "needs",
	});
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 2_000,
		envelope: "wants",
	});

	const october = await ana.query(api.transactions.list, {
		today: "2026-10-20",
	});
	expect(october.rows.map((row) => row.amountCents)).toEqual([2_000, 1_000, 50_000]);

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 3_000,
		envelope: "needs",
	});

	const november = await ana.query(api.transactions.list, {
		today: "2026-11-01",
	});
	expect(november.rows.map((row) => row.amountCents)).toEqual([3_000]);
});

test("updateIncome S/ 100 → S/ 200 then deleteIncome restores envelopes from before the income", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 10_000,
	});
	const id = await incomeId(t, 10_000);
	await ana.mutation(api.transactions.updateIncome, {
		id,
		amountCents: 20_000,
	});
	await ana.mutation(api.transactions.deleteIncome, { id });
	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after).toMatchObject({
		needsCents: before.needsCents,
		wantsCents: before.wantsCents,
		savingsCents: before.savingsCents,
	});
});

test("a note counts its length after trimming: 40 characters save, 41 fail", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	const note = "n".repeat(40);

	await ana.mutation(api.transactions.addExpense, {
		amountCents: 5_000,
		envelope: "needs",
		note: `  ${note}  `,
	});
	await expect(
		ana.mutation(api.transactions.addExpense, {
			amountCents: 5_000,
			envelope: "needs",
			note: `${note}n`,
		}),
	).rejects.toThrow("Revisa los datos e inténtalo otra vez.");

	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-20",
	});
	expect(rows.filter((row) => row.kind === "expense").map((row) => row.note)).toEqual([note]);
});

test("an Extra Bono of S/ 200 straight to Ahorro leaves the number of the day unchanged", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, {
		amountCents: 20_000,
		extra: { type: "bonus", toSavings: true },
	});

	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after).toEqual({
		...before,
		assigned: { ...before.assigned, savingsCents: before.assigned.savingsCents + 20_000 },
		savingsCents: before.savingsCents + 20_000,
	});
});

test("an Extra Bono of S/ 200 to the envelopes splits 50/30/20 and raises the number of the day", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, {
		amountCents: 20_000,
		extra: { type: "bonus", toSavings: false },
	});

	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after).toMatchObject({
		needsCents: before.needsCents + 10_000,
		wantsCents: before.wantsCents + 6_000,
		savingsCents: before.savingsCents + 4_000,
	});
	expect(after.leftCents).toBeGreaterThan(before.leftCents);
});

test("list marks an Extra and leaves a cycle income unmarked", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 20_000,
		extra: { type: "repayment", toSavings: false },
	});

	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-20",
	});
	expect(rows.map((row) => [row.amountCents, row.extra, row.startsOn])).toEqual([
		[20_000, true, null],
		[50_000, false, null],
	]);
});

test("a cycle income on 30 Oct waits for the cycle that starts on 1 Nov and leaves today's number alone", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });

	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toEqual(before);
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-30",
	});
	expect(rows[0]).toMatchObject({ amountCents: 100_000, startsOn: "2026-11-01", extra: false });

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: before.needsCents + 50_000,
		wantsCents: before.wantsCents + 30_000,
		savingsCents: 20_000,
	});
});

test("an Extra on 30 Oct stays in October", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, {
		amountCents: 100_000,
		extra: { type: "gratification", toSavings: false },
	});

	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after.needsCents).toBe(before.needsCents + 50_000);
});

test("28 Oct income stays in this cycle; 29 Oct, the third day from the end, waits for November", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-28T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, { amountCents: 10_000 });
	vi.setSystemTime(new Date("2026-10-29T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, { amountCents: 20_000 });

	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-29",
	});
	expect(rows.map((row) => [row.amountCents, row.startsOn])).toEqual([
		[20_000, "2026-11-01"],
		[10_000, null],
		[50_000, null],
	]);
});

test("editing an early income to S/ 2,000 changes what November starts with", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-30",
	});

	await ana.mutation(api.transactions.updateIncome, {
		id: rows[0].id,
		amountCents: 200_000,
	});

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: 25_000 + 100_000,
		wantsCents: 15_000 + 60_000,
		savingsCents: 40_000,
	});
});

test("deleting an early income leaves November with only what carried over", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-30",
	});

	await ana.mutation(api.transactions.deleteIncome, { id: rows[0].id });

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: 25_000,
		wantsCents: 15_000,
		savingsCents: 0,
	});
});

test("editing a Bono that went straight to Ahorro keeps it in Ahorro", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 20_000,
		extra: { type: "bonus", toSavings: true },
	});
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-20",
	});

	await ana.mutation(api.transactions.updateIncome, {
		id: rows[0].id,
		amountCents: 30_000,
	});

	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after).toEqual({
		...before,
		assigned: { ...before.assigned, savingsCents: before.assigned.savingsCents + 10_000 },
		savingsCents: before.savingsCents + 10_000,
	});
});

test("an early income is not assigned money until the November cycle starts", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, {
		today: "2026-10-30",
	});

	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });

	const during = await ana.query(api.balances.getHome, {
		today: "2026-10-30",
	});
	expect(during.assigned).toEqual(before.assigned);

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	const november = await ana.query(api.balances.getHome, {
		today: "2026-11-01",
	});
	expect(november.assigned).toEqual({
		needsCents: 75_000,
		wantsCents: 45_000,
		savingsCents: 20_000,
	});
});

test("an income on the last day of the cycle, 31 Oct, starts November", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-31T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });

	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toEqual(before);
	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: 25_000 + 50_000,
		wantsCents: 15_000 + 30_000,
		savingsCents: 20_000,
	});
});

test("an Extra registered with an early income does not start November as income", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, {
		amountCents: 100_000,
		extra: { type: "bonus", toSavings: false },
	});
	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });

	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));
	await ana.mutation(api.cycles.ensureOpen, {});

	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-11-01",
	});
	expect(rows.map((row) => [row.amountCents, row.extra, row.startsOn])).toEqual([
		[100_000, false, null],
	]);
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: 25_000 + 50_000 + 50_000,
		wantsCents: 15_000 + 30_000 + 30_000,
		savingsCents: 20_000,
	});
});

test("opening November twice does not duplicate the early income", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	await ana.mutation(api.transactions.addIncome, { amountCents: 100_000 });
	vi.setSystemTime(new Date("2026-11-01T17:00:00.000Z"));

	await ana.mutation(api.cycles.ensureOpen, {});
	const first = await ana.query(api.balances.getHome, { today: getLimaDate() });
	await ana.mutation(api.cycles.ensureOpen, {});

	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toEqual(first);
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-11-01",
	});
	expect(rows.map((row) => row.amountCents)).toEqual([100_000]);
});

test("choosing the rest of October on 30 Oct puts the income in the current cycle", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, {
		amountCents: 100_000,
		forNextCycle: false,
	});

	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toMatchObject({
		needsCents: before.needsCents + 50_000,
		wantsCents: before.wantsCents + 30_000,
		savingsCents: before.savingsCents + 20_000,
	});
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-30",
	});
	expect(rows[0]).toMatchObject({ amountCents: 100_000, startsOn: null });
});

test("choosing November on 30 Oct waits for the new cycle, same as sending nothing", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	vi.setSystemTime(new Date("2026-10-30T17:00:00.000Z"));
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });

	await ana.mutation(api.transactions.addIncome, {
		amountCents: 100_000,
		forNextCycle: true,
	});

	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toEqual(before);
	const { rows } = await ana.query(api.transactions.list, {
		today: "2026-10-30",
	});
	expect(rows[0]).toMatchObject({ amountCents: 100_000, startsOn: "2026-11-01" });
});

test("list with a limit returns only the newest movements, as Inicio asks for 5", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	for (const amountCents of [1_000, 2_000, 3_000, 4_000, 5_000, 6_000]) {
		await ana.mutation(api.transactions.addExpense, {
			amountCents,
			envelope: "needs",
		});
	}
	const args = { today: getLimaDate() };
	const recent = await ana.query(api.transactions.list, { ...args, limit: 5 });
	expect(recent.rows.map((row) => row.amountCents)).toEqual([6_000, 5_000, 4_000, 3_000, 2_000]);
	expect((await ana.query(api.transactions.list, args)).rows).toHaveLength(7);
	for (const limit of [0, -1, 1.5, 501, Number.NaN]) {
		await expect(ana.query(api.transactions.list, { ...args, limit })).rejects.toThrow(
			"Revisa los datos",
		);
	}
});

test("the 61st write in a minute is rejected, then allowed after a minute", async () => {
	const t = harness();
	vi.useFakeTimers({ now: new Date("2026-10-20T17:00:00.000Z") });
	const ana = await signIn(t, "ana@correo.com", "Ana");
	await ana.mutation(api.profiles.completeOnboarding, { ...onboard, name: "Ana" });

	for (let i = 0; i < 60; i++) {
		await ana.mutation(api.transactions.addExpense, {
			amountCents: 1,
			envelope: "needs",
		});
	}
	await expect(
		ana.mutation(api.transactions.addExpense, {
			amountCents: 1,
			envelope: "needs",
		}),
	).rejects.toThrow("Vas muy rápido. Espera un momento.");

	vi.setSystemTime(new Date("2026-10-20T17:01:00.000Z"));
	await ana.mutation(api.transactions.addExpense, {
		amountCents: 1,
		envelope: "needs",
	});
});

test("an expense of 10.5 cents is rejected and stores nothing; 299 cents saves exactly", async () => {
	const t = harness();
	const ana = await anaOnOct20(t);
	const before = await ana.query(api.balances.getHome, { today: getLimaDate() });
	const expenseRows = async () =>
		(await ana.query(api.transactions.list, { today: "2026-10-20" })).rows.filter(
			(row) => row.kind === "expense",
		);

	await expect(
		ana.mutation(api.transactions.addExpense, {
			amountCents: 10.5,
			envelope: "needs",
		}),
	).rejects.toThrow("Revisa los datos e inténtalo otra vez.");
	expect(await ana.query(api.balances.getHome, { today: getLimaDate() })).toEqual(before);
	expect(await expenseRows()).toHaveLength(0);

	await ana.mutation(api.transactions.addExpense, {
		amountCents: 299,
		envelope: "needs",
	});
	const after = await ana.query(api.balances.getHome, { today: getLimaDate() });
	expect(after.needsCents).toBe(before.needsCents - 299);
	expect((await expenseRows()).map((row) => row.amountCents)).toEqual([299]);
});

test("movement validation rejects invalid cents, excess amounts and long notes", async () => {
	const ana = await anaOnOct20(harness());
	for (const amountCents of [0, -1, 1.5, 100000000.5]) {
		await expect(ana.mutation(api.transactions.addIncome, { amountCents })).rejects.toThrow(
			"Revisa los datos",
		);
	}
	await expect(
		ana.mutation(api.transactions.addIncome, { amountCents: 100000001 }),
	).rejects.toThrow("El monto máximo es S/ 1 000 000");
	await expect(
		ana.mutation(api.transactions.addIncome, { amountCents: 1, note: "a".repeat(41) }),
	).rejects.toThrow("Revisa los datos");
	await ana.mutation(api.transactions.addIncome, { amountCents: 100000000 });
});
