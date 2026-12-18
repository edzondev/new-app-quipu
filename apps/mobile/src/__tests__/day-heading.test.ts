import { describe, expect, test } from "vitest";
import { dayHeading, groupByDay } from "@/features/movements/day-heading";

describe("dayHeading", () => {
	test("today and yesterday by name", () => {
		expect(dayHeading("2026-12-17", "2026-12-17")).toBe("Hoy");
		expect(dayHeading("2026-12-16", "2026-12-17")).toBe("Ayer");
	});

	test("earlier days with weekday and day", () => {
		expect(dayHeading("2026-12-12", "2026-12-17")).toBe("Sábado 12");
		expect(dayHeading("2026-11-30", "2026-12-17")).toBe("Lunes 30");
	});

	test("yesterday across a month", () => {
		expect(dayHeading("2026-11-30", "2026-12-01")).toBe("Ayer");
	});
});

describe("groupByDay", () => {
	test("keeps the order and puts each day under its heading", () => {
		const rows = [
			{ id: "a", date: "2026-12-17" },
			{ id: "b", date: "2026-12-17" },
			{ id: "c", date: "2026-12-16" },
			{ id: "d", date: "2026-12-12" },
		];
		expect(groupByDay(rows, "2026-12-17")).toEqual([
			{ title: "Hoy", data: [rows[0], rows[1]] },
			{ title: "Ayer", data: [rows[2]] },
			{ title: "Sábado 12", data: [rows[3]] },
		]);
	});

	test("no rows, no groups", () => {
		expect(groupByDay([], "2026-12-17")).toEqual([]);
	});
});
