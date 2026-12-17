import { afterEach, test, expect, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness, onboardUser, TODAY } from "./harness";
afterEach(() => {
	vi.useRealTimers();
});
test("home has only the daily amount, remaining days and envelope bars", async () => {
	const { as } = await onboardUser(harness(), "ana@correo.com", "Ana");
	await as.mutation(api.transactions.addExpense, { amountCents: 500, envelope: "needs" });
	expect(await as.query(api.balances.getHome, { today: TODAY })).toEqual({
		needsCents: 29500,
		wantsCents: 10000,
		savingsCents: 10000,
		assigned: { needsCents: 30000, wantsCents: 10000, savingsCents: 10000 },
		daysLeft: 26,
		leftCents: 1038,
	});
});
