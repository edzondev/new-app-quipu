import { describe, expect, test } from "vitest";
import {
	answerEyebrow,
	barHeights,
	barLabels,
	leftEyebrow,
	periodLabel,
	type Total,
} from "@/features/register/answer-rules";

describe("barHeights", () => {
	test("the week that spent the most is the tallest, and the others in proportion", () => {
		expect(barHeights([1_900, 3_100, 1_200, 4_000])).toEqual([38, 62, 24, 80]);
	});

	test("a week without spends has no bar, and a small one still shows", () => {
		expect(barHeights([0, 10_000, 1])).toEqual([0, 80, 4]);
	});

	test("one week alone reaches the top", () => {
		expect(barHeights([1_250])).toEqual([80]);
	});

	test("nothing spent leaves every bar empty", () => {
		expect(barHeights([0, 0])).toEqual([0, 0]);
	});
});

const TODAY = "2026-12-19";
const total = (over: Partial<Total>): Total => ({
	kind: "total",
	metric: "spent",
	envelope: null,
	period: "range",
	from: "2026-11-01",
	to: "2026-11-30",
	totalCents: 0,
	count: 0,
	bars: [0],
	byMonth: false,
	singular: "gasto",
	plural: "gastos",
	...over,
});

describe("what an answer is about", () => {
	test.each([
		[{ period: "unsaid" }, "Este ciclo"],
		[{ period: "previous_cycle" }, "Ciclo anterior"],
		[{ period: "last_month" }, "Noviembre"],
		[{ period: "this_month", from: "2026-12-01", to: TODAY }, "Diciembre"],
		[{ period: "range", from: "2025-12-01", to: "2025-12-31" }, "Diciembre 2025"],
		[{ period: "today", from: TODAY, to: TODAY }, "Hoy"],
		[{ period: "range", from: "2026-11-05", to: "2026-11-05" }, "5 nov."],
		[{ period: "since", from: "2026-09-01", to: TODAY }, "1 set. – 19 dic."],
		[{ period: "range", from: "2025-12-20", to: "2026-01-05" }, "20 dic. 2025 – 5 ene."],
		// Half a month is not the month.
		[{ period: "range", from: "2026-11-01", to: "2026-11-15" }, "1 nov. – 15 nov."],
	] as const)("%o is «%s»", (over, label) => {
		expect(answerEyebrow(total(over), TODAY)).toBe(label);
	});

	test("an envelope, the incomes and the savings say so first", () => {
		expect(answerEyebrow(total({ envelope: "wants", period: "current_cycle" }), TODAY)).toBe(
			"Gustos · este ciclo",
		);
		expect(answerEyebrow(total({ metric: "income" }), TODAY)).toBe("Ingresos · noviembre");
		expect(
			answerEyebrow(
				total({ metric: "saved", period: "since", from: "2026-09-01", to: TODAY }),
				TODAY,
			),
		).toBe("Ahorro · 1 set. – 19 dic.");
		expect(periodLabel(total({ period: "yesterday" }), TODAY)).toBe("ayer");
	});

	test("«cuánto me queda» counts the days left", () => {
		expect(leftEyebrow(27)).toBe("Te queda · faltan 27 días");
		expect(leftEyebrow(1)).toBe("Te queda · falta 1 día");
	});
});

describe("barLabels", () => {
	test("weeks are S1, S2…", () => {
		expect(barLabels(total({ bars: [1, 2, 3] }))).toEqual(["S1", "S2", "S3"]);
	});

	test("months are their first letters, also across the year", () => {
		expect(barLabels(total({ byMonth: true, from: "2026-09-01", bars: [1, 2, 3, 4] }))).toEqual([
			"Set",
			"Oct",
			"Nov",
			"Dic",
		]);
		expect(barLabels(total({ byMonth: true, from: "2025-12-20", bars: [1, 2] }))).toEqual([
			"Dic",
			"Ene",
		]);
	});
});
