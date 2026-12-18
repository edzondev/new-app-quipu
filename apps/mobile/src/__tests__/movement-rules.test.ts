import { describe, expect, test } from "vitest";
import { type Movement, problemOf, readyToSave } from "@/features/register/movement-rules";

const taxi: Movement = { kind: "spend", envelope: "needs", amountCents: 1_200, note: "Taxi" };
const sueldo: Movement = { kind: "income", extra: null, amountCents: 250_000, note: "Sueldo" };

describe("readyToSave", () => {
	test("a spend goes to its envelope, and one for Ahorro is a saving", () => {
		expect(readyToSave([taxi, { ...taxi, envelope: "savings", note: "" }])).toEqual({
			movements: [
				{ kind: "expense", envelope: "needs", amountCents: 1_200, note: "Taxi" },
				{ kind: "saving", amountCents: 1_200, note: "" },
			],
		});
	});

	test("an income is for this cycle, and an extra goes whole to Ahorro", () => {
		expect(readyToSave([sueldo, { ...sueldo, extra: "bonus", note: "Bono" }])).toEqual({
			movements: [
				{ kind: "income", amountCents: 250_000, note: "Sueldo", forNextCycle: false },
				{
					kind: "income",
					amountCents: 250_000,
					note: "Bono",
					extra: { type: "bonus", toSavings: true },
					forNextCycle: false,
				},
			],
		});
	});

	test.each([
		["null", null],
		["zero", 0],
	])("one amount that is %s saves none of them", (_, amountCents) => {
		expect(readyToSave([sueldo, { ...taxi, amountCents }, taxi])).toEqual({
			error: "Falta el monto de Taxi.",
		});
		expect(readyToSave([{ ...taxi, amountCents, note: "" }])).toEqual({ error: "Falta un monto." });
	});
});

describe("problemOf", () => {
	test("spends with their amounts have no problem", () => {
		expect(problemOf([taxi, taxi])).toBe("");
		expect(problemOf([])).toBe("");
	});

	test("an income belongs in Hablar, whatever else is missing", () => {
		expect(problemOf([{ ...taxi, amountCents: null }, sueldo])).toBe(
			"Aquí solo anotas gastos. El ingreso anótalo con Hablar.",
		);
	});

	test("a spend without its amount", () => {
		expect(problemOf([taxi, { ...taxi, amountCents: null, note: "Café" }])).toBe(
			"Falta el monto de Café.",
		);
	});
});
