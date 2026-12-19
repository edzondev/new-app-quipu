import { afterEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { harness, onboardUser, signIn, TODAY } from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

const HEADER = '"Fecha","Tipo","Sobre","Concepto","Monto"';

/** The file without its BOM, line by line. */
function linesOf(csv: string | null) {
	expect(csv?.startsWith("\uFEFF")).toBe(true);
	expect(csv?.endsWith("\r\n")).toBe(true);
	return (csv ?? "").slice(1).trimEnd().split("\r\n");
}

test("brings the whole history, newest first, with each kind of movement", async () => {
	const t = harness();
	const ana = await onboardUser(t, "ana@correo.com", "Ana");
	await ana.as.mutation(api.goals.add, { name: "Viaje a Cusco", targetCents: 100_000 });
	const { goals } = await ana.as.query(api.goals.list, {});
	const goalId = goals[0]?.id;
	await ana.as.mutation(api.transactions.addExpense, {
		amountCents: 1_200,
		envelope: "needs",
		note: "Taxi",
	});
	vi.setSystemTime(new Date("2026-10-22T17:00:00Z"));
	await ana.as.mutation(api.transactions.addMovements, {
		movements: [{ kind: "income", amountCents: 250_000, note: "Sueldo" }],
	});
	await ana.as.mutation(api.transactions.addSaving, { amountCents: 10_000, goalId });
	await ana.as.mutation(api.transactions.addExpense, {
		amountCents: 4_000,
		envelope: "wants",
		note: "VM*ELECTROVIBE",
	});

	expect(linesOf(await ana.as.query(api.transactions.exportCsv, {}))).toEqual([
		HEADER,
		`"2026-10-22","Gasto","Gustos","VM*ELECTROVIBE","40.00"`,
		// A saving into a goal is named by its goal.
		`"2026-10-22","Ahorro","","Viaje a Cusco","100.00"`,
		`"2026-10-22","Ingreso","","Sueldo","2500.00"`,
		`"${TODAY}","Gasto","Necesidades","Taxi","12.00"`,
		// What Primeros pasos noted as today's money.
		`"${TODAY}","Ingreso","","","500.00"`,
	]);
});

test.each([
	['=HYPERLINK("http://x")', `"'=HYPERLINK(""http://x"")"`],
	["+51 999", `"'+51 999"`],
	["-2+3", `"'-2+3"`],
	["@Tambo", `"'@Tambo"`],
	["＝1+1", `"'＝1+1"`],
	['Pan, leche y "queso"', `"Pan, leche y ""queso"""`],
	["Menú 2+2", `"Menú 2+2"`],
])("a concept like %j is kept as text", async (note, cell) => {
	const t = harness();
	const ana = await onboardUser(t, "ana@correo.com", "Ana");
	await ana.as.mutation(api.transactions.addExpense, { amountCents: 850, envelope: "wants", note });
	const [, row] = linesOf(await ana.as.query(api.transactions.exportCsv, {}));
	expect(row).toBe(`"${TODAY}","Gasto","Gustos",${cell},"8.50"`);
});

test("has only the movements of who asks", async () => {
	const t = harness();
	const ana = await onboardUser(t, "ana@correo.com", "Ana");
	const luis = await onboardUser(t, "luis@correo.com", "Luis");
	await ana.as.mutation(api.transactions.addExpense, {
		amountCents: 100,
		envelope: "needs",
		note: "De Ana",
	});
	await luis.as.mutation(api.transactions.addExpense, {
		amountCents: 200,
		envelope: "needs",
		note: "De Luis",
	});

	const anas = (await ana.as.query(api.transactions.exportCsv, {})) ?? "";
	expect(anas).toContain("De Ana");
	expect(anas).not.toContain("De Luis");
	// The header, Luis's spend and what Primeros pasos noted.
	expect(linesOf(await luis.as.query(api.transactions.exportCsv, {}))).toHaveLength(3);
	// Signed out, nothing.
	await expect(t.query(api.transactions.exportCsv, {})).rejects.toThrow();
});

test("is null with no movements yet", async () => {
	const t = harness();
	const ana = await signIn(t, "ana@correo.com", "Ana");
	expect(await ana.query(api.transactions.exportCsv, {})).toBeNull();
});
