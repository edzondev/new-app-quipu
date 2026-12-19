import { describe, expect, test } from "vitest";
import { barHeights } from "@/features/register/answer-rules";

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
