import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
	addMovements,
	deleteMovement,
	editMovement,
	readDemo,
	removeMovements,
	saveSetup,
	setDemo,
	signIn,
	spendableToday,
	startFirstDay,
} from "../lib/demo";

// The example account in the middle of its cycle: Necesidades S/ 1,016.48, Gustos S/ 492.50 and
// Ahorro S/ 720.00, S/ 22.00 spent today and 22 days left.
beforeEach(() => {
	vi.useFakeTimers();
	signIn();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("an income", () => {
	test("deleted after the reparto changes takes back what it added", () => {
		const before = readDemo().envelopes;
		const [id = 0] = addMovements([{ concept: "Sueldo", cents: 250_000, kind: "income" }]);
		setDemo({ split: { needs: 60, wants: 30 } });

		removeMovements([id]);

		expect(readDemo().envelopes).toEqual(before);
	});

	test("deleted and brought back with «Deshacer» adds what it added the first time", () => {
		const [id = 0] = addMovements([{ concept: "Sueldo", cents: 250_000, kind: "income" }]);
		const added = readDemo().envelopes;
		setDemo({ split: { needs: 60, wants: 30 } });

		deleteMovement(id);
		readDemo().toast?.undo?.();

		expect(readDemo().envelopes).toEqual(added);
	});

	test("edited keeps its reparto, so deleting it later leaves nothing behind", () => {
		const before = readDemo().envelopes;
		const [id = 0] = addMovements([{ concept: "Sueldo", cents: 250_000, kind: "income" }]);
		setDemo({ split: { needs: 60, wants: 30 } });

		editMovement(id, { cents: 300_000 });
		expect(readDemo().envelopes.needs - before.needs).toBe(150_000);
		removeMovements([id]);

		expect(readDemo().envelopes).toEqual(before);
	});
});

describe("Puedes gastar hoy", () => {
	test("the example account starts at S/ 47.59", () => {
		expect(spendableToday(readDemo())).toBe(4_759);
	});

	test("deleting yesterday's Cine of S/ 32 raises it to S/ 49.04", () => {
		deleteMovement(3);

		expect(spendableToday(readDemo())).toBe(4_904);
	});

	test("deleting today's Café of S/ 9.50 gives it back whole", () => {
		deleteMovement(2);

		expect(spendableToday(readDemo())).toBe(4_759 + 950);
	});
});

describe("Configuración", () => {
	/** Confirmar in Configuración, then Empezar in Tu reparto with what was confirmed. */
	function start(incomeCents: number, todayCents: number) {
		saveSetup(incomeCents, todayCents);
		const { setup } = readDemo();
		if (!setup) throw new Error("Configuración was not saved");
		startFirstDay(setup);
	}

	test("what you have today fills the envelopes of the first day", () => {
		start(250_000, 80_000);

		const demo = readDemo();
		expect(demo.envelopes).toEqual({ needs: 40_000, wants: 24_000, savings: 16_000 });
		expect(demo.incomeCents).toBe(250_000);
		expect(spendableToday(demo)).toBe(2_133);
	});

	test.each([
		[0, 0],
		[80_000, 2_133],
		[250_000, 6_667],
	])("with %i cents today, you can spend %i cents a day", (todayCents, daily) => {
		start(250_000, todayCents);

		expect(spendableToday(readDemo())).toBe(daily);
	});

	test("there is none until Confirmar, and Confirmar alone changes no balance", () => {
		expect(readDemo().setup).toBeNull();
		const before = readDemo().envelopes;

		saveSetup(250_000, 80_000);

		expect(readDemo().setup).toEqual({ incomeCents: 250_000, todayCents: 80_000 });
		expect(readDemo().envelopes).toEqual(before);
	});

	test("confirming again keeps only the last amounts", () => {
		saveSetup(250_000, 0);
		start(300_000, 90_000);

		expect(readDemo().incomeCents).toBe(300_000);
		expect(spendableToday(readDemo())).toBe(2_400);
	});
});
