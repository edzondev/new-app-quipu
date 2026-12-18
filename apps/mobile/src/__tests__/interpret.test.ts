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

	test("«taxi 12 y café» keeps the taxi in its envelope and the café apart", () => {
		expect(interpret("taxi 12 y café")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: 1_200, note: "Taxi" },
			{ kind: "spend", pocket: "wants", amountCents: null, note: "Café" },
		]);
	});

	test("an income and a spend without an amount stay apart, in the order said", () => {
		expect(interpret("me pagaron 2500 y gasté en taxi")).toEqual([
			{ kind: "income", extra: null, amountCents: 250_000, note: "" },
			{ kind: "spend", pocket: "needs", amountCents: null, note: "Taxi" },
		]);
		expect(interpret("gasté en taxi y me pagaron 2500")).toEqual([
			{ kind: "spend", pocket: "needs", amountCents: null, note: "Taxi" },
			{ kind: "income", extra: null, amountCents: 250_000, note: "" },
		]);
	});

	/**
	 * Where each movement goes, its amount and its concept. One without an amount shows «?»: Escribir
	 * does not save it, so its envelope does not matter.
	 */
	const read = (text: string) =>
		interpret(text).map((movement) => [
			movement.amountCents === null ? "?" : movement.kind === "income" ? "income" : movement.pocket,
			movement.amountCents,
			movement.note,
		]);

	// In doubt a stretch without an amount is a movement of its own: Escribir then asks for its amount
	// instead of saving it merged into another one, whether or not its words are known.
	test.each([
		[
			"taxi 12 y pasaje",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Pasaje"],
			],
		],
		[
			"taxi 12 y cafés",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Cafés"],
			],
		],
		[
			"taxi 12 y gaseosa",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Gaseosa"],
			],
		],
		[
			"taxi 12 y una galleta",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Galleta"],
			],
		],
		[
			"taxi 12 hoy y café",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Café"],
			],
		],
		[
			"delivery 30, una pizza",
			[
				["wants", 3_000, "Delivery"],
				["?", null, "Pizza"],
			],
		],
		[
			"taxi 12, café, menú 15",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Café"],
				["needs", 1_500, "Menú"],
			],
		],
		// A detail that would move the taxi to another envelope is another movement.
		[
			"taxi 12 al aeropuerto y café",
			[
				["needs", 1_200, "Taxi al aeropuerto"],
				["?", null, "Café"],
			],
		],
		[
			"taxi 12 y en la tarde un café",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Tarde un café"],
			],
		],
		[
			"taxi 12 y de ahí un café",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Ahí un café"],
			],
		],
		[
			"taxi 12 y para la noche una pizza",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Noche una pizza"],
			],
		],
		[
			"taxi 12, en la tarde un café, menú 15",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Tarde un café"],
				["needs", 1_500, "Menú"],
			],
		],
		// A new verb after a whole movement starts another one.
		[
			"taxi 12 y gasté en café",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Café"],
			],
		],
		[
			"taxi 12, gasté en pan",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Pan"],
			],
		],
		[
			"12 de taxi y compré un café",
			[
				["needs", 1_200, "Taxi"],
				["?", null, "Café"],
			],
		],
		[
			"gasté en taxi y pagué 12 de luz",
			[
				["?", null, "Taxi"],
				["needs", 1_200, "Luz"],
			],
		],
		[
			"gasté en taxi y ahorré 50",
			[
				["?", null, "Taxi"],
				["savings", 5_000, ""],
			],
		],
		// Another type, even with no concept: the income never turns into a spend of S/ 2,500.
		[
			"me pagaron 2500 y gasté todo",
			[
				["income", 250_000, ""],
				["?", null, ""],
			],
		],
		[
			"cobré 2500 y gasté",
			[
				["income", 250_000, ""],
				["?", null, ""],
			],
		],
		[
			"me yapearon 50 y pagué",
			[
				["income", 5_000, ""],
				["?", null, ""],
			],
		],
		[
			"taxi 12 y ahorré",
			[
				["needs", 1_200, "Taxi"],
				["?", null, ""],
			],
		],
		[
			"taxi 12 y me pagaron",
			[
				["needs", 1_200, "Taxi"],
				["?", null, ""],
			],
		],
	])("«%s» gives a movement without an amount", (text, movements) => {
		expect(read(text)).toEqual(movements);
	});

	// A filler, the pocket, how, where or what for, the list of a detail, or the concept of an amount
	// that has none.
	test.each([
		["luz y agua 80", "needs", 8_000, "Luz y agua"],
		["luz, agua y gas 120", "needs", 12_000, "Luz agua y gas"],
		["12 de luz y agua", "needs", 1_200, "Luz y agua"],
		["pagué luz y agua 80", "needs", 8_000, "Luz y agua"],
		["pagué 50 de luz, agua y gas", "needs", 5_000, "Luz agua y gas"],
		["menú y café 20", "wants", 2_000, "Menú y café"],
		["20 de menú y café", "wants", 2_000, "Menú y café"],
		["gasté 20 en menú y café", "wants", 2_000, "Menú y café"],
		["compré pan y pagué 5", "needs", 500, "Pan"],
		["compré en el tambo y gasté 18.50", "wants", 1_850, "Tambo"],
		["me depositaron el sueldo, 2500", "income", 250_000, "Sueldo"],
		["almuerzo 15, pagué con yape", "needs", 1_500, "Almuerzo con yape"],
		["taxi 12 y pagué en efectivo", "needs", 1_200, "Taxi en efectivo"],
		["taxi 12 y lo pagué con tarjeta BCP", "needs", 1_200, "Taxi con tarjeta BCP"],
		["taxi 12 y yapeé", "needs", 1_200, "Taxi"],
		["taxi 12 y le yapeé", "needs", 1_200, "Taxi"],
		["taxi 12, de la casa al super", "needs", 1_200, "Taxi de la casa al super"],
		["menú 15, en el mercado", "needs", 1_500, "Menú en el mercado"],
		["taxi 12, para ir al colegio", "needs", 1_200, "Taxi para ir al colegio"],
		["taxi 20 ida y vuelta", "needs", 2_000, "Taxi ida y vuelta"],
		["taxi 12 de ida y vuelta", "needs", 1_200, "Taxi de ida y vuelta"],
		["pasaje 3 ida y vuelta", "needs", 300, "Pasaje ida y vuelta"],
		["menú 12 con entrada y segundo", "needs", 1_200, "Menú con entrada y segundo"],
		["almuerzo 15 con sopa y segundo", "needs", 1_500, "Almuerzo con sopa y segundo"],
		["ceviche 25 con chicha y canchita", "needs", 2_500, "Ceviche con chicha y canchita"],
		["jugo 8 de papaya y fresa", "needs", 800, "Jugo de papaya y fresa"],
		["mercado 80 de verduras y fruta", "needs", 8_000, "Mercado de verduras y fruta"],
		["chifa 30 para mí y mi esposa", "wants", 3_000, "Chifa para mí y mi esposa"],
		["ahorré 50, para el viaje", "savings", 5_000, "Viaje"],
		["ahorré 50 y es para el viaje", "savings", 5_000, "Viaje"],
		["guardé 100, para la universidad", "savings", 10_000, "Universidad"],
		["tambo 18.50, gustos", "wants", 1_850, "Tambo"],
		["taxi 12, gustos", "wants", 1_200, "Taxi"],
		["taxi 12 y ya", "needs", 1_200, "Taxi"],
		["taxi 12 y ya está", "needs", 1_200, "Taxi"],
		["taxi 12, eso sería todo", "needs", 1_200, "Taxi"],
		["taxi 12, gracias", "needs", 1_200, "Taxi"],
	])("«%s» is still one movement", (text, where, amount, note) => {
		expect(read(text)).toEqual([[where, amount, note]]);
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
