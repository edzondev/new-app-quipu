import { afterEach, test, expect, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { DAY, harness, onboardUser, TODAY } from "./harness";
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
		overCents: 0,
		spent: { needsCents: 500, wantsCents: 0 },
		split: { needs: 60, wants: 20, savings: 20 },
		startDate: TODAY,
		endDate: "2026-11-14",
	});
});

test("over today's amount says by how much, and the spending of other days counts in its envelope", async () => {
	const { as } = await onboardUser(harness(), "ana@correo.com", "Ana");
	await as.mutation(api.transactions.addExpense, { amountCents: 600, envelope: "wants" });
	vi.advanceTimersByTime(DAY);
	const tomorrow = "2026-10-21";
	// S/ 394 left over 25 days: S/ 15.76 a day.
	expect(await as.query(api.balances.getHome, { today: tomorrow })).toMatchObject({
		leftCents: 1576,
		overCents: 0,
	});
	await as.mutation(api.transactions.addExpense, { amountCents: 1576, envelope: "needs" });
	expect(await as.query(api.balances.getHome, { today: tomorrow })).toMatchObject({
		leftCents: 0,
		overCents: 0,
	});
	await as.mutation(api.transactions.addExpense, { amountCents: 24, envelope: "needs" });
	expect(await as.query(api.balances.getHome, { today: tomorrow })).toMatchObject({
		leftCents: 0,
		overCents: 24,
		spent: { needsCents: 1600, wantsCents: 600 },
	});
});
