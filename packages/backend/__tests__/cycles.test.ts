import { afterEach, test, expect, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness, onboardUser } from "./harness";
afterEach(() => {
	vi.useRealTimers();
});
test("closing once carries spending and saves the rest as free savings", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
	await as.mutation(api.cycles.ensureOpen, {});
	await as.mutation(api.cycles.ensureOpen, {});
	expect(await as.query(api.goals.list, {})).toEqual({ goals: [], freeCents: 10000 });
	expect(await as.query(api.balances.getHome, { today: "2026-11-15" })).toMatchObject({
		needsCents: 30000,
		wantsCents: 10000,
		savingsCents: 0,
	});
	expect(await t.run((ctx) => ctx.db.query("transactions").take(10))).toContainEqual(
		expect.objectContaining({ kind: "saving", auto: true, amountCents: 10000 }),
	);
});
