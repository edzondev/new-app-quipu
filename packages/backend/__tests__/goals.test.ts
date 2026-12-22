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
	await expect(
		as.mutation(api.goals.add, { name: "Casa", targetCents: 100_000_001 }),
	).rejects.toThrow("El monto máximo es S/ 1 000 000");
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

test("topping up a goal uses this cycle's Ahorro first, then what was saved before without a goal", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	await as.mutation(api.goals.add, { name: "Laptop", targetCents: 240_000 });
	const { id } = (await as.query(api.goals.list, {})).goals[0];
	const money = async () => {
		const { freeCents, goals } = await as.query(api.goals.list, {});
		const { savingsCents } = await as.query(api.balances.getHome, { today: TODAY });
		return { cycle: savingsCents, free: freeCents, goal: goals[0].savedCents };
	};
	await as.mutation(api.transactions.addSaving, { amountCents: 3000 });
	await as.mutation(api.transactions.addSaving, { amountCents: 2000 });
	expect(await money()).toEqual({ cycle: 5000, free: 5000, goal: 0 });

	await as.mutation(api.goals.fund, { id, amountCents: 1000 });
	expect(await money()).toEqual({ cycle: 4000, free: 5000, goal: 1000 });

	// S/ 40 left in the cycle, the whole S/ 30 and only S/ 5 of the S/ 20.
	await as.mutation(api.goals.fund, { id, amountCents: 7500 });
	expect(await money()).toEqual({ cycle: 0, free: 1500, goal: 8500 });

	await expect(as.mutation(api.goals.fund, { id, amountCents: 1501 })).rejects.toThrow(
		"Solo tienes S/ 15.00 para este ahorro. Baja el monto.",
	);
	expect(await money()).toEqual({ cycle: 0, free: 1500, goal: 8500 });
	await as.mutation(api.goals.fund, { id, amountCents: 1500 });
	expect(await money()).toEqual({ cycle: 0, free: 0, goal: 10_000 });
});

test("topping up does not touch another goal or another person", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000 });
	await as.mutation(api.goals.add, { name: "Laptop", targetCents: 9000 });
	const [viaje, laptop] = (await as.query(api.goals.list, {})).goals;
	await as.mutation(api.transactions.addSaving, { amountCents: 10_000, goalId: viaje.id });
	await other.as.mutation(api.transactions.addSaving, { amountCents: 10_000 });

	await expect(as.mutation(api.goals.fund, { id: laptop.id, amountCents: 1 })).rejects.toThrow(
		"Solo tienes S/ 0.00",
	);
	await expect(
		other.as.mutation(api.goals.fund, { id: viaje.id, amountCents: 100 }),
	).rejects.toThrow("No encontramos este dato.");
	expect((await other.as.query(api.goals.list, {})).freeCents).toBe(10_000);
	expect((await as.query(api.goals.list, {})).goals.map((goal) => goal.savedCents)).toEqual([
		10_000, 0,
	]);
});

test.each([0, -100, 1.5, Number.NaN])("topping up with %d is rejected", async (amountCents) => {
	const { as } = await onboardUser(harness(), "ana@correo.com", "Ana");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000 });
	const { id } = (await as.query(api.goals.list, {})).goals[0];
	await as.mutation(api.transactions.addSaving, { amountCents: 2000 });
	await expect(as.mutation(api.goals.fund, { id, amountCents })).rejects.toThrow(/Revisa/);
	expect(await as.query(api.goals.list, {})).toMatchObject({
		freeCents: 2000,
		goals: [{ savedCents: 0 }],
	});
});

test("deleting a goal can move its money to Gustos, and only that goal's", async () => {
	const t = harness();
	const { as } = await onboardUser(t, "ana@correo.com", "Ana");
	const other = await onboardUser(t, "luis@correo.com", "Luis");
	await as.mutation(api.goals.add, { name: "Viaje", targetCents: 5000 });
	await as.mutation(api.goals.add, { name: "Laptop", targetCents: 9000 });
	const [viaje, laptop] = (await as.query(api.goals.list, {})).goals;
	await as.mutation(api.transactions.addSaving, { amountCents: 1000 });
	await as.mutation(api.transactions.addSaving, { amountCents: 2500, goalId: viaje.id });
	await as.mutation(api.transactions.addSaving, { amountCents: 500, goalId: laptop.id });
	const before = await as.query(api.balances.getHome, { today: TODAY });

	await expect(other.as.mutation(api.goals.remove, { id: viaje.id, to: "wants" })).rejects.toThrow(
		"No encontramos este dato.",
	);
	await as.mutation(api.goals.remove, { id: viaje.id, to: "wants" });

	expect(await as.query(api.goals.list, {})).toEqual({
		freeCents: 1000,
		goals: [{ ...laptop, savedCents: 500 }],
	});
	const after = await as.query(api.balances.getHome, { today: TODAY });
	expect(after.wantsCents).toBe(before.wantsCents + 2500);
	expect(after.assigned.wantsCents).toBe(before.assigned.wantsCents + 2500);
	expect(after.needsCents).toBe(before.needsCents);
	expect(after.savingsCents).toBe(before.savingsCents);
	expect(after.leftCents).toBeGreaterThan(before.leftCents);
});
