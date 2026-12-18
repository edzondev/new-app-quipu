import { describe, expect, test } from "vitest";
import { conceptOf, labelOf, type ListRow, toRestore } from "@/features/movements/row";

const spend: ListRow = {
	// @ts-expect-error An id is a branded string that only Convex makes.
	id: "t1",
	kind: "expense",
	amountCents: 1_250,
	date: "2026-12-16",
	note: "Taxi",
	envelope: "needs",
	goalId: null,
	extra: false,
	extraType: null,
	toSavings: false,
	allocation: null,
	startsOn: null,
};
const saving: ListRow = { ...spend, kind: "saving", envelope: "savings", note: null };
const allocation = { needsCents: 625, wantsCents: 375, savingsCents: 250 };
const income: ListRow = { ...spend, kind: "income", envelope: null, note: "Sueldo", allocation };

describe("what a row says", () => {
	test("the concept or, without one, its kind", () => {
		expect([spend, saving, { ...income, note: null }].map(conceptOf)).toEqual([
			"Taxi",
			"Ahorro",
			"Ingreso",
		]);
	});

	test("the envelope, or what an income is for", () => {
		const extra: ListRow = { ...income, extra: true, extraType: "bonus" };
		const next: ListRow = { ...income, startsOn: "2027-01-01" };
		expect([spend, saving, income, extra, next].map(labelOf)).toEqual([
			"Necesidades",
			"Ahorro",
			"Ingreso",
			"Ingreso extra",
			"Ingreso · Para enero",
		]);
	});
});

describe("toRestore", () => {
	const common = { amountCents: 1_250, note: "Taxi", date: "2026-12-16" };

	test("a spend keeps its day and envelope", () => {
		expect(toRestore(spend)).toEqual({ ...common, kind: "expense", envelope: "needs" });
	});

	test("a saving keeps its goal", () => {
		// @ts-expect-error An id is a branded string that only Convex makes.
		expect(toRestore({ ...saving, goalId: "g1" })).toEqual({
			...common,
			kind: "saving",
			note: undefined,
			goalId: "g1",
		});
	});

	test("an income keeps its allocation, its extra type and the cycle it was for", () => {
		expect(toRestore({ ...income, startsOn: "2027-01-01" })).toEqual({
			...common,
			note: "Sueldo",
			kind: "income",
			extra: undefined,
			forNextCycle: true,
			allocation,
		});
		expect(
			toRestore({ ...income, extra: true, extraType: "bonus", toSavings: true }),
		).toMatchObject({ extra: { type: "bonus", toSavings: true }, forNextCycle: false });
	});
});
