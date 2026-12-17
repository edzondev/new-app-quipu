import { describe, expect, test } from "vitest";
import { cycleNames } from "../shared/dates";

describe("cycleNames, for Registrar's early salary", () => {
	test("a cycle that ends with its month is named by month, as before", () => {
		expect(cycleNames("2026-10-31")).toEqual({
			nextStart: "2026-11-01",
			current: "lo que queda de octubre",
			next: "noviembre",
		});
	});

	test("a quincena that ends on the 15th is told by its real dates, not by the month", () => {
		expect(cycleNames("2026-10-15")).toEqual({
			nextStart: "2026-10-16",
			current: "lo que queda, hasta el 15 oct",
			next: "el próximo ciclo",
		});
	});
});
