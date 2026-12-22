import { expect, test } from "vitest";
import { longDate, planLine, trialDays, yearlySaving } from "@/features/plus/plus-rules";

const DEC_19_2027 = Date.parse("2027-12-19T17:00:00Z");

test("a date reads as in the design, in Lima", () => {
	expect(longDate(DEC_19_2027)).toBe("19 dic. 2027");
	expect(longDate(Date.parse("2027-01-01T04:59:00Z"))).toBe("31 dic. 2026");
	expect(longDate(Date.parse("2027-09-05T17:00:00Z"))).toBe("5 sept. 2027");
});

test("the plan line says the plan, and whether it renews or ends", () => {
	const yearly: Parameters<typeof planLine>[0] = {
		interval: "year",
		renews: true,
		expiresAt: DEC_19_2027,
	};
	expect(planLine(yearly)).toBe("Plan anual. Se renueva el 19 dic. 2027.");
	expect(planLine({ ...yearly, interval: "month", renews: false })).toBe(
		"Plan mensual. Termina el 19 dic. 2027.",
	);
	// A plan the app does not know yet: only the date.
	expect(planLine({ ...yearly, interval: null })).toBe("Se renueva el 19 dic. 2027.");
});

test("the yearly saving is rounded, and nothing when there is none", () => {
	expect(yearlySaving(12.9, 89.9)).toBe(42);
	expect(yearlySaving(10, 120)).toBeNull();
	expect(yearlySaving(10, 130)).toBeNull();
	expect(yearlySaving(0, 89.9)).toBeNull();
});

test("a trial reads in days, whether Google Play counts days or weeks", () => {
	expect(trialDays({ unit: "DAY", value: 14 })).toBe(14);
	expect(trialDays({ unit: "WEEK", value: 2 })).toBe(14);
	expect(trialDays({ unit: "MONTH", value: 1 })).toBeNull();
});
