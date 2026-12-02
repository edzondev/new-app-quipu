import { describe, expect, it } from "vitest";
import {
	amountParts,
	dueLabel,
	envelopeFillPercent,
	freeCents,
	spendSubtitle,
	todaySpendSummary,
} from "@/features/home/today-spend";

const free = { needsCents: 100_000, wantsCents: 50_000, pendingCents: 20_000, spentTodayCents: 0 };

describe("freeCents", () => {
	it("is Necesidades + Gustos minus what is left to pay", () => {
		expect(freeCents(free)).toBe(130_000);
	});

	it("adds back what was spent today, because the day's base does not drop with each expense", () => {
		expect(freeCents({ ...free, needsCents: 98_500, spentTodayCents: 1_500 })).toBe(130_000);
	});

	it("never goes below zero", () => {
		expect(freeCents({ ...free, needsCents: -90_000, wantsCents: 1_000 })).toBe(0);
	});

	it("keeps the cents", () => {
		expect(freeCents({ ...free, needsCents: 100_005, pendingCents: 0 })).toBe(150_005);
	});
});

describe("amountParts", () => {
	it("splits whole soles from two decimals", () => {
		expect(amountParts(6_859)).toEqual({ whole: "68", decimals: "59" });
	});

	it("pads the decimals and groups the thousands", () => {
		expect(amountParts(5)).toEqual({ whole: "0", decimals: "05" });
		expect(amountParts(123_456)).toEqual({ whole: "1,234", decimals: "56" });
		expect(amountParts(0)).toEqual({ whole: "0", decimals: "00" });
	});
});

describe("todaySpendSummary", () => {
	const day = { overCents: 0, spentTodayCents: 0, leftCents: 6_859, dailyCents: 6_859 };

	it("shows the daily number before spending anything", () => {
		expect(todaySpendSummary(day)).toEqual({
			whole: "68",
			decimals: "59",
			label: "Puedes gastar hoy",
			over: false,
			daily: true,
		});
	});

	it("shows what is left once something was spent today", () => {
		expect(todaySpendSummary({ ...day, spentTodayCents: 1_500, leftCents: 5_359 })).toMatchObject({
			whole: "53",
			decimals: "59",
			label: "Te queda hoy",
			over: false,
			daily: false,
		});
	});

	it("shows the overspend when the backend says you went over, even if you also spent today", () => {
		expect(todaySpendSummary({ ...day, spentTodayCents: 9_000, overCents: 2_141 })).toMatchObject({
			whole: "21",
			decimals: "41",
			label: "Hoy te pasaste",
			over: true,
			daily: false,
		});
	});

	it("in Nuestro espacio speaks to both", () => {
		expect(todaySpendSummary(day, true).label).toBe("Pueden gastar hoy juntos");
		expect(todaySpendSummary({ ...day, spentTodayCents: 1_500 }, true).label).toBe("Les queda hoy");
		expect(todaySpendSummary({ ...day, overCents: 1 }, true).label).toBe("Hoy se pasaron");
	});

	it("shows S/ 0.00 when the whole day is spent exactly (not over)", () => {
		expect(todaySpendSummary({ ...day, spentTodayCents: 6_859, leftCents: 0 })).toMatchObject({
			whole: "0",
			decimals: "00",
			label: "Te queda hoy",
			over: false,
		});
	});

	it("shows S/ 0.00 as the daily number when nothing is free", () => {
		expect(todaySpendSummary({ ...day, dailyCents: 0, leftCents: 0 })).toMatchObject({
			whole: "0",
			decimals: "00",
			label: "Puedes gastar hoy",
			daily: true,
		});
	});
});

describe("spendSubtitle", () => {
	const cycle = { daysLeft: 8, startDate: "2026-12-01", endDate: "2026-12-09" };

	it("says how many days are left, capitalized", () => {
		const text = spendSubtitle(cycle, false, false);
		expect(text).toBe(text.charAt(0).toUpperCase() + text.slice(1));
		expect(text).not.toContain("Sin comprometer");
	});

	it("adds that the cycle is not compromised while nothing was spent today", () => {
		expect(spendSubtitle(cycle, false, true)).toMatch(/^Sin comprometer tu ciclo\. .+\.$/);
	});

	it("in Nuestro espacio names the cycle range", () => {
		expect(spendSubtitle(cycle, true, true)).toContain("ciclo 1 dic");
	});
});

describe("envelopeFillPercent", () => {
	it("is what is left of what was assigned, as a percentage", () => {
		expect(envelopeFillPercent(25_000, 100_000)).toBe(25);
	});

	it("stays between 0 and 100", () => {
		expect(envelopeFillPercent(-5_000, 100_000)).toBe(0);
		expect(envelopeFillPercent(150_000, 100_000)).toBe(100);
	});

	it("is empty when nothing was assigned", () => {
		expect(envelopeFillPercent(10_000, 0)).toBe(0);
	});
});

describe("dueLabel", () => {
	it("counts from today", () => {
		expect(dueLabel("2026-12-02", "2026-12-02")).toBe("Vence hoy");
		expect(dueLabel("2026-12-03", "2026-12-02")).toBe("Vence mañana");
		expect(dueLabel("2026-12-09", "2026-12-02")).toBe("Vence en 7 días");
	});

	it("says how long ago it fell due", () => {
		expect(dueLabel("2026-12-01", "2026-12-02")).toBe("Venció ayer");
		expect(dueLabel("2026-11-29", "2026-12-02")).toBe("Venció hace 3 días");
	});
});
