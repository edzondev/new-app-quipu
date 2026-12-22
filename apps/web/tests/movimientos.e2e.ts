import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { movement, open, spend, startFirstDay } from "./support";

test.describe("movimientos", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
		await spend(screen, { amount: "100", note: "Mercado", from: "Necesidades" });
		await spend(screen, { amount: "20", note: "Taxi", from: "Necesidades" });
		await spend(screen, { amount: "32", note: "Cine", from: "Gustos" });
		await open({ app, browser }, "/movements");
		await screen.getByRole("tab", "Todos", { selected: true }).waitFor();
	});

	test.each([
		{ filter: "Todos", rows: [/Cine/, /Taxi/, /Mercado/, /Ingreso/] },
		{ filter: "Necesidades", rows: [/Taxi/, /Mercado/] },
		{ filter: "Gustos", rows: [/Cine/] },
		{ filter: "Ingresos", rows: [/Ingreso.*\+ S\/ 800\.00/] },
	])("el filtro $filter muestra solo lo suyo", async ({ filter, rows }, { screen }) => {
		await screen.getByRole("tab", filter).tap();

		await expect(screen.getByRole("tab", filter)).toHaveAttribute("aria-selected", "true");
		await expect(screen.getByRole("listitem")).toHaveText(rows);
	});

	test("un filtro sin movimientos lo dice", async ({ screen }) => {
		await screen.getByRole("tab", "Ahorro").tap();

		await expect(screen.getByText("Nada en Ahorro este ciclo.")).toBeVisible();
		await expect(screen.getByRole("listitem")).toHaveCount(0);
	});

	test("cambiar de sobre con un filtro puesto lo saca de la lista", async ({ screen }) => {
		await screen.getByRole("tab", "Necesidades").tap();
		await movement(screen, "Mercado").getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByText(/^Gustos · S\//).tap();
		await dialog.getByRole("button", "Guardar").tap();
		await dialog.waitFor({ state: "hidden" });

		await expect(screen.getByRole("listitem")).toHaveText([/Taxi/]);
		await expect(screen.getByText(/^4 movimientos en este ciclo/)).toBeVisible();
	});
});
