import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { hasTooManyDecimals, parseCents, toCents } from "./budget.ts";

describe("toCents", () => {
	test("a comma with one or two trailing digits is the decimal mark", () => {
		assert.equal(toCents("12,50"), 1250);
		assert.equal(toCents("12,5"), 1250);
		assert.equal(toCents("12.50"), 1250);
		assert.equal(toCents("12.5"), 1250);
		assert.equal(toCents("19.99"), 1999);
	});

	test("any other comma groups thousands", () => {
		assert.equal(toCents("1,500"), 150_000);
		assert.equal(toCents("1,234"), 123_400);
		assert.equal(toCents("1,240.50"), 124_050);
		assert.equal(toCents("1,234,567"), 123_456_700);
		assert.equal(toCents("1,500,50"), 150_050);
	});

	test("a comma anywhere else is rejected, never dropped", () => {
		for (const raw of ["12,3456", "1234,567", "1,23,456", "1,500,5000", "1,,500", "12,50.5"]) {
			assert.equal(toCents(raw), 0);
		}
	});

	test("an amount too large to be exact in cents is rejected", () => {
		assert.equal(parseCents("9".repeat(20)), null);
	});

	test("a dot with one or two decimals is exact in cents", () => {
		assert.equal(toCents("10.5"), 1050);
		assert.equal(toCents("10.50"), 1050);
		assert.equal(toCents("0.29"), 29);
		assert.equal(toCents("2.99"), 299);
		assert.equal(toCents("3.48"), 348);
		assert.equal(toCents("12"), 1200);
		assert.equal(toCents("0.01"), 1);
	});

	test("a number typed halfway is read as it is", () => {
		assert.equal(toCents(".5"), 50);
		assert.equal(toCents("5."), 500);
		assert.equal(toCents(" 12.5 "), 1250);
	});

	test("three or more decimals are rejected, never rounded", () => {
		for (const raw of ["10.505", "12.345", "1.005", "8.875", "10.500"]) {
			assert.equal(toCents(raw), 0);
		}
	});

	test("what is not a plain number is 0", () => {
		for (const raw of ["", " ", ".", "abc", "-5", "+5", "1e3", "1.2.3"]) {
			assert.equal(toCents(raw), 0);
		}
	});
});

describe("parseCents", () => {
	test("zero is a valid amount", () => {
		assert.equal(parseCents("0"), 0);
		assert.equal(parseCents("0.00"), 0);
	});

	test("empty, text, negatives and 3 decimals are null", () => {
		assert.equal(parseCents(""), null);
		assert.equal(parseCents("abc"), null);
		assert.equal(parseCents("-5"), null);
		assert.equal(parseCents("10.505"), null);
		assert.equal(parseCents("10.500"), null);
	});
});

describe("hasTooManyDecimals", () => {
	test("true only for a number with 3 or more decimals", () => {
		for (const raw of ["10.505", "12.345", "1.005", "8.875", "10.500"]) {
			assert.equal(hasTooManyDecimals(raw), true);
		}
	});

	test("false for 2 decimals, whole numbers, empty and text", () => {
		for (const raw of ["12.34", "12", "12,50", "1,500", "", "abc"]) {
			assert.equal(hasTooManyDecimals(raw), false);
		}
	});
});
