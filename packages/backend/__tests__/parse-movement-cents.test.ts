import { ConvexError } from "convex/values";
import { describe, expect, it } from "vitest";
import { MAX_MOVEMENT_CENTS } from "../shared/budget";
import { BAD_INPUT, MOVEMENT_TOO_LARGE, parseMovementCents } from "../convex/model/input";

describe("parseMovementCents", () => {
	it("rejects zero and negatives", () => {
		expect(() => parseMovementCents(0)).toThrow(ConvexError);
		expect(() => parseMovementCents(-1)).toThrow(new ConvexError(BAD_INPUT));
	});

	it("rejects above max", () => {
		expect(() => parseMovementCents(MAX_MOVEMENT_CENTS + 1)).toThrow(
			new ConvexError(MOVEMENT_TOO_LARGE),
		);
	});

	it("accepts valid cents", () => {
		expect(parseMovementCents(150)).toBe(150);
	});
});
