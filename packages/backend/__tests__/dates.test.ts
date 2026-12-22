import { describe, expect, test } from "vitest";
import { addDays, daysBetween, getLimaDate, isEarlyIncomeWindow } from "../shared/format";
import { dayInMonth, getCycleRange, getEndForPayday, getFirstCycleRange } from "../convex/cycles";

describe("getCycleRange", () => {
	test("monthly from day 1", () => {
		expect(getCycleRange("monthly", 1, "2026-10-15")).toEqual({
			startDate: "2026-10-01",
			endDate: "2026-10-31",
		});
	});

	test("monthly day 31 clamps in February", () => {
		expect(getCycleRange("monthly", 31, "2026-02-10")).toEqual({
			startDate: "2026-01-31",
			endDate: "2026-02-27",
		});
	});

	test("monthly last day across year boundary", () => {
		expect(getCycleRange("monthly", "last", "2027-01-05")).toEqual({
			startDate: "2026-12-31",
			endDate: "2027-01-30",
		});
	});

	test("biweekly first half", () => {
		expect(getCycleRange("biweekly", 1, "2026-10-10")).toEqual({
			startDate: "2026-10-01",
			endDate: "2026-10-15",
		});
	});

	test("biweekly second half", () => {
		expect(getCycleRange("biweekly", 1, "2026-10-20")).toEqual({
			startDate: "2026-10-16",
			endDate: "2026-10-31",
		});
	});

	test("biweekly from the end of the month pays on the 15th in 28, 30 and 31-day months", () => {
		expect(getCycleRange("biweekly", "last", "2026-11-10")).toEqual({
			startDate: "2026-10-31",
			endDate: "2026-11-14",
		});
		expect(getCycleRange("biweekly", "last", "2026-11-20")).toEqual({
			startDate: "2026-11-15",
			endDate: "2026-11-29",
		});
		expect(getCycleRange("biweekly", "last", "2027-02-20")).toEqual({
			startDate: "2027-02-15",
			endDate: "2027-02-27",
		});
		expect(getCycleRange("biweekly", "last", "2027-03-05")).toEqual({
			startDate: "2027-02-28",
			endDate: "2027-03-14",
		});
	});

	test("weekly Sunday start", () => {
		expect(getCycleRange("weekly", 0, "2026-10-29")).toEqual({
			startDate: "2026-10-25",
			endDate: "2026-10-31",
		});
	});
});

describe("dayInMonth", () => {
	test("last day of February non-leap", () => {
		expect(dayInMonth(2026, 1, "last")).toBe("2026-02-28");
	});

	test("day 31 clamps in April", () => {
		expect(dayInMonth(2026, 3, 31)).toBe("2026-04-30");
	});
});

describe("getLimaDate", () => {
	test("23:59 and 00:01 in Lima are different calendar days", () => {
		// Lima is UTC−5. These instants are the same UTC calendar day.
		expect(getLimaDate(new Date("2026-03-16T04:59:00.000Z"))).toBe("2026-03-15");
		expect(getLimaDate(new Date("2026-03-16T05:01:00.000Z"))).toBe("2026-03-16");
	});
});

describe("getFirstCycleRange", () => {
	test("from Oct 20 with payday day 1 ends Oct 31 (short first cycle)", () => {
		expect(getFirstCycleRange("monthly", 1, "2026-10-20")).toEqual({
			startDate: "2026-10-20",
			endDate: "2026-10-31",
		});
	});

	// Payday == today uses `>` (not `>=`) on dates.ts startMonth so the cycle starts today.
	test("payday today → full cycle from today", () => {
		expect(getFirstCycleRange("monthly", 1, "2026-10-01")).toEqual({
			startDate: "2026-10-01",
			endDate: "2026-10-31",
		});
	});

	test("payday tomorrow → one-day cycle", () => {
		expect(getFirstCycleRange("monthly", 21, "2026-10-20")).toEqual({
			startDate: "2026-10-20",
			endDate: "2026-10-20",
		});
	});

	test("monthly day 31 clamps in February", () => {
		expect(getFirstCycleRange("monthly", 31, "2026-02-10")).toEqual({
			startDate: "2026-02-10",
			endDate: "2026-02-27",
		});
	});

	test("biweekly payday today → full first half", () => {
		expect(getFirstCycleRange("biweekly", 1, "2026-10-01")).toEqual({
			startDate: "2026-10-01",
			endDate: "2026-10-15",
		});
	});

	test("biweekly second half short first cycle", () => {
		expect(getFirstCycleRange("biweekly", 1, "2026-10-20")).toEqual({
			startDate: "2026-10-20",
			endDate: "2026-10-31",
		});
	});

	test("weekly payday today → full week", () => {
		// 2026-10-25 is Sunday.
		expect(getFirstCycleRange("weekly", 0, "2026-10-25")).toEqual({
			startDate: "2026-10-25",
			endDate: "2026-10-31",
		});
	});

	test("weekly mid-week → short first cycle", () => {
		expect(getFirstCycleRange("weekly", 0, "2026-10-28")).toEqual({
			startDate: "2026-10-28",
			endDate: "2026-10-31",
		});
	});
});

describe("isEarlyIncomeWindow", () => {
	test("monthly counts the last 3 days, today included", () => {
		expect(isEarlyIncomeWindow("monthly", "2026-10-28", "2026-10-31")).toBe(false);
		expect(isEarlyIncomeWindow("monthly", "2026-10-29", "2026-10-31")).toBe(true);
		expect(isEarlyIncomeWindow("monthly", "2026-10-31", "2026-10-31")).toBe(true);
	});

	test("biweekly counts the last 2 days", () => {
		expect(isEarlyIncomeWindow("biweekly", "2026-10-29", "2026-10-31")).toBe(false);
		expect(isEarlyIncomeWindow("biweekly", "2026-10-30", "2026-10-31")).toBe(true);
	});

	test("weekly counts only the last day", () => {
		expect(isEarlyIncomeWindow("weekly", "2026-10-30", "2026-10-31")).toBe(false);
		expect(isEarlyIncomeWindow("weekly", "2026-10-31", "2026-10-31")).toBe(true);
	});
});

describe("getEndForPayday", () => {
	test.each([
		// [the cycle ends, the new payday, today, it ends now]
		["2026-11-14", 28, "2026-11-05", "2026-11-27"],
		["2026-11-14", 30, "2026-11-05", "2026-11-29"],
		["2026-12-14", 31, "2026-12-05", "2026-12-30"],
		// More than half a month longer: from the 10th to the 29th there is a cycle of its own.
		["2026-11-09", 30, "2026-11-05", "2026-11-09"],
		["2026-11-30", 15, "2026-11-05", "2026-11-14"],
		["2026-11-27", 1, "2026-11-05", "2026-11-30"],
		// Paid tomorrow: it ends today.
		["2026-11-30", 15, "2026-11-14", "2026-11-14"],
		// Paid today: its money lasts until the next one.
		["2026-11-30", 15, "2026-11-15", "2026-12-14"],
		// Paid today, on its last day: it ends today and tomorrow starts another.
		["2026-11-30", 30, "2026-11-30", "2026-11-30"],
		// Paid yesterday, one day before its end.
		["2026-11-14", 12, "2026-11-13", "2026-11-14"],
		// February has no 31.
		["2027-02-14", 31, "2027-02-10", "2027-02-27"],
		// The same day changes nothing.
		["2026-11-14", 15, "2026-11-05", "2026-11-14"],
	])("a cycle to %s, payday on %d chosen on %s: to %s", (end, day, today, expected) => {
		expect(getEndForPayday(end, day, today)).toBe(expected);
	});

	test("every day of a year, from any payday to any other: never over, never more than 47 days", () => {
		const wrong: string[] = [];
		for (let from = 1; from <= 31; from++)
			for (let to = 1; to <= 31; to++)
				for (let offset = 0; offset < 365; offset += 2) {
					const today = addDays("2027-01-01", offset + (from % 2));
					const { startDate, endDate } = getCycleRange("monthly", from, today);
					const end = getEndForPayday(endDate, to, today);
					const days = daysBetween(startDate, end) + 1;
					const start = addDays(end, 1);
					const next = daysBetween(start, getCycleRange("monthly", to, start).endDate) + 1;
					if (end < today || days > 47 || next < 17 || next > 31)
						wrong.push(`${from} → ${to} on ${today}: ${days} days, and then ${next}`);
				}
		expect(wrong).toEqual([]);
	});
});
