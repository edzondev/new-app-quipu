import { describe, expect, test } from "vitest";
import { interpret } from "@/features/register/interpret";

describe("one movement", () => {
	test("«35 soles en almuerzo» is a Necesidades expense", () => {
		expect(interpret("35 soles en almuerzo")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 3_500, note: "Almuerzo" },
		]);
	});

	test("«treinta y cinco soles» reads the amount in words", () => {
		expect(interpret("treinta y cinco soles")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 3_500, note: "" },
		]);
	});

	test("«18.50 tambo gustos» takes the pocket said out loud and leaves it out of the concept", () => {
		expect(interpret("18.50 tambo gustos")).toEqual([
			{ kind: "spend", pocket: "wants", amountCents: 1_850, note: "Tambo" },
		]);
	});

	test("«me pagaron 2500 de sueldo» is income for this cycle", () => {
		expect(interpret("me pagaron 2500 de sueldo")).toEqual([
			{ kind: "income", extra: null, amountCents: 250_000, note: "Sueldo" },
		]);
	});

	test("«ahorré 50» is a saving", () => {
		expect(interpret("ahorré 50")).toEqual([
			{ kind: "spend", pocket: "savings", amountCents: 5_000, note: "" },
		]);
	});

	test("a bonus or a gratificación is extra income", () => {
		expect(interpret("me dieron un bono de 300")).toEqual([
			{ kind: "income", extra: "bonus", amountCents: 30_000, note: "Bono" },
		]);
		expect(interpret("gratificación 1500")).toEqual([
			{ kind: "income", extra: "gratification", amountCents: 150_000, note: "Gratificación" },
		]);
	});
});

describe("amounts", () => {
	test.each([
		["taxi 12.50", 1_250],
		["taxi 12,50", 1_250],
		["taxi 12.5", 1_250],
		["S/ 12.50 taxi", 1_250],
		["taxi doce cincuenta", 1_250],
		["taxi 12 con 50", 1_250],
		["taxi 12 soles con 50 céntimos", 1_250],
		["taxi doce con cincuenta", 1_250],
		["alquiler 1,500", 150_000],
		["alquiler 1.500", 150_000],
		["alquiler 1.500,50", 150_050],
		["alquiler dos mil quinientos", 250_000],
		["alquiler 2 mil", 200_000],
		["alquiler mil quinientos cincuenta", 155_000],
		["alquiler ciento veinticinco", 12_500],
		["un sol de caramelos", 100],
		["pan 50 céntimos", 50],
		["pan cincuenta céntimos", 50],
		["pan 150 céntimos", 150],
		["pan .50", 50],
		["pan ,5", 50],
		["me pagaron 1,5 mil", 150_000],
		["me pagaron 2.5 millones", 250_000_000],
		["caramelos 1 sol y 50 céntimos", 150],
		["caramelos un sol y cincuenta céntimos", 150],
		["taxi doce soles y cincuenta céntimos", 1_250],
	])("%s", (text, amountCents) => {
		expect(interpret(text)).toMatchObject([{ amountCents }]);
	});

	test("«un» before a word is an article, not an amount", () => {
		expect(interpret("un menú 15")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 1_500, note: "Menú" },
		]);
	});
});

describe("several movements", () => {
	test("«taxi 12.50, menú 15 y 8 de pasaje» gives the three expenses", () => {
		expect(interpret("taxi 12.50, menú 15 y 8 de pasaje")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 1_250, note: "Taxi" },
			{ kind: "spend", pocket: "needs", amountCents: 1_500, note: "Menú" },
			{ kind: "spend", pocket: "needs", amountCents: 800, note: "Pasaje" },
		]);
	});

	test("the same phrase said in words", () => {
		expect(interpret("taxi doce cincuenta, menú quince y ocho de pasaje")).toMatchObject([
			{ amountCents: 1_250, note: "Taxi" },
			{ amountCents: 1_500, note: "Menú" },
			{ amountCents: 800, note: "Pasaje" },
		]);
	});

	test("expenses and income mixed in one long phrase", () => {
		expect(
			interpret("me pagaron 2500 de sueldo y gasté 30 en pollo a la brasa, taxi 12 y ahorré 100"),
		).toEqual([
			{ kind: "income", extra: null, amountCents: 250_000, note: "Sueldo" },
			{ kind: "spend", pocket: "wants", amountCents: 3_000, note: "Pollo a la brasa" },
			{ kind: "spend", pocket: "needs", amountCents: 1_200, note: "Taxi" },
			{ kind: "spend", pocket: "savings", amountCents: 10_000, note: "" },
		]);
	});

	test("a comma right after a word is a pause, not decimals", () => {
		expect(interpret("10 de taxi,5 de pan")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 1_000, note: "Taxi" },
			{ kind: "spend", pocket: "needs", amountCents: 500, note: "Pan" },
		]);
	});

	test("«y» between two amounts joins them only when the second one says céntimos", () => {
		expect(interpret("pasaje 2 soles y 50 de pan")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 200, note: "Pasaje" },
			{ kind: "spend", pocket: "needs", amountCents: 5_000, note: "Pan" },
		]);
	});

	test("words after an amount with «en» stay with it even without a pause", () => {
		expect(interpret("35 en almuerzo 10 en pasaje")).toMatchObject([
			{ amountCents: 3_500, note: "Almuerzo" },
			{ amountCents: 1_000, note: "Pasaje" },
		]);
	});

	test("a movement with no telling words takes the kind of the one before", () => {
		expect(interpret("ahorré 50 y 20 más")).toMatchObject([
			{ kind: "spend", pocket: "savings", amountCents: 5_000 },
			{ kind: "spend", pocket: "savings", amountCents: 2_000 },
		]);
	});
});

describe("pocket from the words", () => {
	test.each([
		["cine 20", "wants"],
		["café 8", "wants"],
		["delivery 35", "wants"],
		["pasaje 3", "needs"],
		["luz y agua 80", "needs"],
		["mercado 120", "needs"],
		["algo 10", "needs"],
		["cine 20 necesidades", "needs"],
		["menú 15 gustos", "wants"],
		["50 ahorro", "savings"],
	])("%s → %s", (text, pocket) => {
		expect(interpret(text)).toMatchObject([{ kind: "spend", pocket }]);
	});

	test("«luz y agua» keeps its «y» in the concept", () => {
		expect(interpret("luz y agua 80")).toMatchObject([{ note: "Luz y agua" }]);
	});
});

describe("phrases without an amount or not understood", () => {
	test("a known word without an amount opens with the amount empty", () => {
		expect(interpret("almuerzo")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: null, note: "Almuerzo" },
		]);
		expect(interpret("me pagaron el sueldo")).toEqual([
			{ kind: "income", extra: null, amountCents: null, note: "Sueldo" },
		]);
	});

	test("a phrase that says nothing known gives no movement", () => {
		expect(interpret("hola qué tal")).toEqual([]);
	});

	test("an empty phrase gives no movement", () => {
		expect(interpret("")).toEqual([]);
		expect(interpret("   ")).toEqual([]);
	});

	test("words that are object keys in JavaScript are only words", () => {
		expect(interpret("constructor 20")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 2_000, note: "Constructor" },
		]);
	});

	test("an amount of zero is an empty amount", () => {
		expect(interpret("taxi 0")).toMatchObject([{ amountCents: null, note: "Taxi" }]);
	});
});
