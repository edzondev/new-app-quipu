import { afterEach, test, expect, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness, onboardUser, TODAY } from "./harness";
afterEach(() => {
	vi.useRealTimers();
});
test("deleting a goal releases its savings without crediting the envelope again", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000 });
	const { id } = (await as.query(api.goals.list, {})).goals[0];
	await expect(other.as.mutation(api.goals.remove, { id })).rejects.toThrow();
	await expect(
		other.as.mutation(api.transactions.addSaving, { amountCents: 100, goalId: id }),
	).rejects.toThrow();
	await as.mutation(api.transactions.addSaving, { amountCents: 2500, goalId: id });
	await as.mutation(api.goals.remove, { id });
	expect(await as.query(api.goals.list, {})).toEqual({ freeCents: 2500, goals: [] });
	expect((await as.query(api.balances.getHome, { today: TODAY })).savingsCents).toBe(7500);
});
