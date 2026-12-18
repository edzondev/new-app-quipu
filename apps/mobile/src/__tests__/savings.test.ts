import { describe, expect, it } from "vitest";
import { progressPercent } from "../features/savings/progress";
import { checkAmount } from "../lib/amount";

describe("progressPercent", () => {
	it.each([
		[0, 120_000, 0],
		[34_000, 120_000, 28],
		[60_000, 240_000, 25],
		[15_000, 45_000, 33],
		[1, 120_000, 0],
		[119_999, 120_000, 99],
		[120_000, 120_000, 100],
		[150_000, 120_000, 100],
	])("%i of %i cents fills %i%%", (saved, target, percent) => {
		expect(progressPercent(saved, target)).toBe(percent);
	});
});

describe("checkAmount", () => {
	it.each(["1200", "1,200.00", "0.50", ".5", " 340 "])("accepts %j", (value) => {
		expect(checkAmount({ value })).toBeUndefined();
	});

	it.each(["", "   "])("asks for an amount when %j", (value) => {
		expect(checkAmount({ value })).toBe("Escribe un monto.");
	});

	it.each(["0", "0.00", "abc", "12.345", "-5", "1.500,50"])("rejects %j", (value) => {
		expect(checkAmount({ value })).toBe("Revisa el monto.");
	});
});
