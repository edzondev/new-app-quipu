import { describe, expect, it } from "vitest";
import { parseCents } from "../lib/amount";

describe("parseCents", () => {
	it.each([
		["1500", 150000],
		["1,500", 150000],
		["1,500.75", 150075],
		["12,50", 1250],
		["12.5", 1250],
		[" 80 ", 8000],
		["0", 0],
	])("reads %j as %i cents", (raw, cents) => {
		expect(parseCents(raw)).toBe(cents);
	});

	it.each(["", "   ", "abc", "-5", "12.345", "12,345.678", "1.2.3"])("rejects %j", (raw) => {
		expect(parseCents(raw)).toBeNull();
	});
});
