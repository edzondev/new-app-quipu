import { afterEach, test, expect, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness, onboardUser, TODAY } from "./harness";
afterEach(() => {
	vi.useRealTimers();
});

// onboardUser puts S/ 100.00 in the Ahorro envelope (20% of S/ 500).

test("creates a goal with a trimmed name and nothing saved yet", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	await as.mutation(api.goals.add, { name: "  Viaje a Cusco ", targetCents: 120_000 });
	expect(await as.query(api.goals.list, {})).toEqual({
		freeCents: 0,
		goals: [
			{
				id: expect.any(String),
				name: "Viaje a Cusco",
				targetCents: 120_000,
				targetMonth: null,
				savedCents: 0,
			},
		],
	});
	await expect(as.mutation(api.goals.add, { name: "   ", targetCents: 100 })).rejects.toThrow(
		"Revisa los datos e inténtalo otra vez.",
	);
	await expect(as.mutation(api.goals.add, { name: "Laptop", targetCents: 0 })).rejects.toThrow(
		"Revisa los datos e inténtalo otra vez.",
	);
});

test("editing a goal's name and amount keeps its month and what it has saved", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000, targetMonth: "2027-03" });
	const { id } = (await as.query(api.goals.list, {})).goals[0];
	await as.mutation(api.transactions.addSaving, { amountCents: 1500, goalId: id });

	// The phone sends the month it read, so a goal made on the web keeps it.
	await as.mutation(api.goals.update, {
		id,
		name: "Viaje a Cusco",
		targetCents: 120_000,
		targetMonth: "2027-03",
	});
	expect((await as.query(api.goals.list, {})).goals).toEqual([
		{ id, name: "Viaje a Cusco", targetCents: 120_000, targetMonth: "2027-03", savedCents: 1500 },
	]);
	await expect(
		other.as.mutation(api.goals.update, { id, name: "Mío", targetCents: 100 }),
	).rejects.toThrow("No encontramos este dato.");
});

test("contributing to a goal adds to it and takes it from the Ahorro envelope", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Laptop", targetCents: 240_000 });
	const { id } = (await as.query(api.goals.list, {})).goals[0];

	await as.mutation(api.transactions.addSaving, { amountCents: 4000, goalId: id });
	await as.mutation(api.transactions.addSaving, { amountCents: 2000, goalId: id });
	expect((await as.query(api.goals.list, {})).goals[0].savedCents).toBe(6000);
	expect((await as.query(api.balances.getHome, { today: TODAY })).savingsCents).toBe(4000);

	// More than the envelope holds saves nothing, and the amount can be lowered and saved once.
	await expect(
		as.mutation(api.transactions.addSaving, { amountCents: 4001, goalId: id }),
	).rejects.toThrow("Solo tienes S/ 40.00 para este ahorro. Baja el monto.");
	expect((await as.query(api.goals.list, {})).goals[0].savedCents).toBe(6000);
	await as.mutation(api.transactions.addSaving, { amountCents: 4000, goalId: id });
	expect((await as.query(api.goals.list, {})).goals[0].savedCents).toBe(10_000);
	expect((await as.query(api.balances.getHome, { today: TODAY })).savingsCents).toBe(0);

	await expect(
		other.as.mutation(api.transactions.addSaving, { amountCents: 100, goalId: id }),
	).rejects.toThrow("No encontramos este dato.");
});

test("deleting a goal moves its money to Ahorro general without crediting the envelope again", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000 });
	await as.mutation(api.goals.add, { name: "Laptop", targetCents: 9000 });
	const [viaje, laptop] = (await as.query(api.goals.list, {})).goals;
	await expect(other.as.mutation(api.goals.remove, { id: viaje.id })).rejects.toThrow();
	await as.mutation(api.transactions.addSaving, { amountCents: 1000 });
	await as.mutation(api.transactions.addSaving, { amountCents: 2500, goalId: viaje.id });
	await as.mutation(api.transactions.addSaving, { amountCents: 500, goalId: laptop.id });

	await as.mutation(api.goals.remove, { id: viaje.id });
	expect(await as.query(api.goals.list, {})).toEqual({
		freeCents: 3500,
		goals: [{ ...laptop, savedCents: 500 }],
	});
	expect((await as.query(api.balances.getHome, { today: TODAY })).savingsCents).toBe(6000);
});
