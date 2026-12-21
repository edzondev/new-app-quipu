import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness } from "./harness";

const error = vi.spyOn(console, "error");
beforeEach(() => {
	vi.useFakeTimers();
	error.mockReset();
});
afterEach(() => {
	vi.useRealTimers();
});

const app = "1.0.0 build";

test("writes in the logs what a phone without a session reports", async () => {
	await harness().mutation(api.clientErrors.report, { place: "token", message: "500", app });
	expect(error.mock.calls).toEqual([["App · token · 500 · 1.0.0 build"]]);
});

test("keeps a report in one short line", async () => {
	const message = `uno\nApp · token · falso ${"x".repeat(5_000)}`;
	await harness().mutation(api.clientErrors.report, { place: "token", message, app });
	const line = String(error.mock.calls[0][0]);
	expect(line).not.toContain("\n");
	expect(line.length).toBeLessThan(420);
});

test("drops in silence what passes 60 in a minute, and takes more later", async () => {
	const t = harness();
	const send = () => t.mutation(api.clientErrors.report, { place: "token", message: "500", app });
	for (let i = 0; i < 65; i++) await send();
	expect(error).toHaveBeenCalledTimes(60);
	vi.advanceTimersByTime(60_000);
	await send();
	expect(error).toHaveBeenCalledTimes(61);
});
