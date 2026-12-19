// What the answer to a question shows. Apart from the sheet so Vitest can run it.
import type { api } from "@quipu/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

/** What «¿cuánto gasté en taxi este mes?» was answered with. */
export type Answer = NonNullable<FunctionReturnType<typeof api.interpreter.interpret>["answer"]>;

/** q-weeks: the bar of the week that spent the most is this tall, in points. */
const TALLEST = 80;
/** A week that spent something never looks empty. */
const SHORTEST = 4;

/** Each week's bar, in points, measured against the week that spent the most. */
export function barHeights(weeks: number[]): number[] {
	const most = Math.max(0, ...weeks);
	return weeks.map((cents) =>
		cents > 0 ? Math.max(SHORTEST, Math.round((cents / most) * TALLEST)) : 0,
	);
}
