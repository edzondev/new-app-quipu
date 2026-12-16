import { expect, it } from "vitest";
import { interpret, readAmount } from "./interpret";

it("interpreta un gasto dicho o escrito", () => {
	expect(interpret("treinta y cinco soles en almuerzo con amigos")).toEqual({
		amountCents: 3500,
		concept: "almuerzo con amigos",
		envelope: "wants",
	});
	expect(interpret("18.50 tambo gustos")).toEqual({
		amountCents: 1850,
		concept: "tambo",
		envelope: "wants",
	});
	expect(interpret("12,50")).toEqual(interpret("12.50"));
});
it.each([
	"12,345",
	"12.345",
	"-5",
	"menos cinco",
	"1000001",
	"un millón uno",
	"1,2,3",
	"12 taxi 15 menú",
	"doce taxi y quince menú",
	"doce coma uno dos tres",
])("rechaza %s", (phrase) => {
	expect(interpret(phrase)).toHaveProperty("error");
});
it.each([
	["tengo ochocientos soles", 80000],
	["doce coma cero cinco", 1205],
	["un millón de soles", 100000000],
	["dos mil quinientos", 250000],
	["veintidós", 2200],
	["treinta y cinco coma cincuenta", 3550],
	["un millón", 100000000],
	["cero", 0],
	["almuerzo", null],
] as const)("monto de %s", (phrase, cents) => {
	expect(interpret(phrase)).toMatchObject({ amountCents: cents });
});
it("respeta el sobre explícito, incluso ahorro, y limita la nota", () => {
	expect(interpret("necesidades tambo 12")).toEqual({
		amountCents: 1200,
		concept: "tambo",
		envelope: "needs",
	});
	expect(interpret("taxi 5 ahorro")).toMatchObject({ envelope: "savings" });
	expect(interpret("5 " + "a".repeat(45))).toMatchObject({ concept: "a".repeat(40) });
});
it("aplica los mismos límites al corregir", () => {
	for (const raw of ["12,345", "-5", "1000000.01", ""])
		expect(readAmount(raw)).toHaveProperty("error");
});
