import { describe, expect, it } from "vitest";
import {
	amountParts,
	crisisNote,
	dueLabel,
	envelopeFillPercent,
	freeCents,
	heroSize,
	isPayLate,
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

describe("heroSize", () => {
	it("is 88 for up to three digits", () => {
		expect(heroSize("0")).toBe(88);
		expect(heroSize("68")).toBe(88);
		expect(heroSize("123")).toBe(88);
	});

	it("steps down with the thousands separator and each extra digit", () => {
		expect(heroSize("1,234")).toBe(68);
		expect(heroSize("12,345")).toBe(56);
		expect(heroSize("123,456")).toBe(48);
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

	it("with the pay late names the cycle range and the days left, not the promise", () => {
		const text = spendSubtitle(cycle, false, true, true);
		expect(text).toMatch(/^Ciclo 1 dic . 9 dic\. .+\.$/);
		expect(text).not.toContain("Sin comprometer");
	});
});

describe("isPayLate", () => {
	const late = { hasIncome: false, empty: false, startDate: "2026-11-01" };

	it("is the day after the cycle opened with a carry and no pay registered", () => {
		expect(isPayLate(late, "2026-11-02", false)).toBe(true);
	});

	it("is not the opening day: that one asks «¿Ya te pagaron?»", () => {
		expect(isPayLate(late, "2026-11-01", false)).toBe(false);
	});

	it("goes away once the pay is registered", () => {
		expect(isPayLate({ ...late, hasIncome: true }, "2026-11-02", false)).toBe(false);
	});

	it("is not shown over the empty cycle, which already asks for the pay", () => {
		expect(isPayLate({ ...late, empty: true }, "2026-11-02", false)).toBe(false);
	});

	it("is only for the personal space", () => {
		expect(isPayLate(late, "2026-11-02", true)).toBe(false);
	});
});

describe("crisisNote", () => {
	const crisis = {
		hasIncome: true,
		dailyCents: 0,
		overCents: 0,
		needsCents: 4_120,
		wantsCents: 0,
	};

	it("names only what ran out", () => {
		expect(crisisNote(crisis)).toBe("Gustos se agotó.");
		expect(crisisNote({ ...crisis, needsCents: 0, wantsCents: 3_000 })).toBe(
			"Necesidades se agotó.",
		);
	});

	it("names both when both ran out", () => {
		expect(crisisNote({ ...crisis, needsCents: -500 })).toBe("Necesidades y Gustos se agotaron.");
	});

	it("says it is all committed when the envelopes still have money", () => {
		expect(crisisNote({ ...crisis, wantsCents: 3_000 })).toBe(
			"Lo que queda del ciclo ya está comprometido.",
		);
	});

	it("is not a crisis while there is a number to spend", () => {
		expect(crisisNote({ ...crisis, dailyCents: 1 })).toBeNull();
	});

	it("is not a crisis when the day is already overspent: that is «Hoy te pasaste»", () => {
		expect(crisisNote({ ...crisis, overCents: 500 })).toBeNull();
	});

	it("is not a crisis without income in the cycle: that is C2 or C2c", () => {
		expect(crisisNote({ ...crisis, hasIncome: false })).toBeNull();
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
