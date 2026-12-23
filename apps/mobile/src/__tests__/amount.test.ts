import { describe, expect, it } from "vitest";
import { amountText, parseCents } from "../lib/amount";

describe("parseCents", () => {
	it.each([
		["1500", 150000],
		["1,500", 150000],
		["12,345", 1234500],
		["1,234,567", 123456700],
		["1,500.75", 150075],
		["12,50", 1250],
		["1,5", 150],
		["1,500,50", 150050],
		["12.5", 1250],
		["12.", 1200],
		[".5", 50],
		[" 80 ", 8000],
		["0", 0],
	])("reads %j as %i cents", (raw, cents) => {
		expect(parseCents(raw)).toBe(cents);
	});

	it.each([
		"",
		"   ",
		".",
		"abc",
		"-5",
		"12.345",
		"12,345.678",
		"1.2.3",
		"12,3456",
		"1234,567",
		"1,23,456",
		"1,500,5000",
		"1,,500",
		"12,50.5",
		"9".repeat(20),
	])("rejects %j", (raw) => {
		expect(parseCents(raw)).toBeNull();
	});
});

// The amounts heard are shown in a field and read back from it when they are saved.
describe("amountText", () => {
	it.each([1, 50, 115, 150, 5000, 150000, 100_000_000])(
		"keeps %i cents when read back",
		(cents) => {
			expect(parseCents(amountText(cents))).toBe(cents);
		},
	);

	it("leaves the field empty without an amount", () => {
		expect(amountText(null)).toBe("");
	});
});
