import { afterEach, expect, test, vi } from "vitest";
import { hasPlus } from "../convex/model/plus";
import { harness, subscribe, DAY, START } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

const NOW = Date.parse(START);
const past = new Date(NOW - DAY).toISOString();
const future = new Date(NOW + 10 * DAY).toISOString();
const states: [string, Parameters<typeof subscribe>[2], boolean][] = [
	["active", { status: "active" }, true],
	["trialing", { status: "trialing" }, true],
	["past_due, the grace period", { status: "past_due" }, true],
	["active but set to cancel at period end", { cancelAtPeriodEnd: true }, true],
	["active with its period end already behind", { currentPeriodEnd: past }, true],
	[
		"canceled with the paid period still running",
		{ status: "canceled", currentPeriodEnd: future },
		false,
	],
	["canceled and the paid period closed", { status: "canceled", currentPeriodEnd: past }, false],
	[
		"revoked: ended, though its paid period was still open",
		{ status: "canceled", endedAt: past, currentPeriodEnd: future },
		false,
	],
	["unpaid", { status: "unpaid" }, false],
	["incomplete", { status: "incomplete" }, false],
];

test.each(states)("%s", async (_, status, expected) => {
	const t = harness();
	await subscribe(t, "one", status);
	expect(await t.run((ctx) => hasPlus(ctx, "one"))).toBe(expected);
	expect(await t.run((ctx) => hasPlus(ctx, "two"))).toBe(false);
});
