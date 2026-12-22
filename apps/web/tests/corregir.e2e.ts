import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { envelope, movement, spend, startFirstDay } from "./support";

test.describe("corregir un gasto", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
		// The newest goes first: «Mercado» is the second one shown.
		await spend(screen, { amount: "100", note: "Mercado" });
		await spend(screen, { amount: "20", note: "Taxi" });
	});

	test("cambiar monto y sobre devuelve al sobre de antes", async ({ screen }) => {
		await movement(screen, "Mercado").getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByLabel("Monto").fill("30.50");
		await dialog.getByText(/^Gustos · S\//).tap();
		await dialog.getByRole("button", "Guardar").tap();

		await expect(movement(screen, "Mercado")).toContainText("Gustos · hoy − S/ 30.50");
		await expect(movement(screen, "Taxi")).toContainText("− S/ 20.00");
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 380.00 de S/ 400.00");
		await expect(envelope(screen, "Gustos")).toContainText("S/ 209.50 de S/ 240.00");
	});

	test("bajar a un céntimo y volver deja los sobres como estaban", async ({ screen }) => {
		for (const amount of ["0.01", "100"]) {
			await movement(screen, "Mercado").getByRole("button").tap();
			const dialog = screen.getByRole("dialog", "Registrar");
			await dialog.getByLabel("Monto").fill(amount);
			await dialog.getByRole("button", "Guardar").tap();
			await dialog.waitFor({ state: "hidden" });
		}

		await expect(movement(screen, "Mercado")).toContainText("− S/ 100.00");
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 280.00 de S/ 400.00");
	});

	test("eliminar devuelve el monto y no toca el otro gasto", async ({ screen }) => {
		await movement(screen, "Mercado").getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByText("¿Eliminar este gasto? El monto vuelve a su sobre.").waitFor();
		await dialog.getByRole("button", "Eliminar").tap();

		await expect(movement(screen, "Mercado")).toHaveCount(0);
		await expect(movement(screen, "Taxi")).toContainText("− S/ 20.00");
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 380.00 de S/ 400.00");
	});

	test("doble clic al confirmar no elimina de más", async ({ screen }) => {
		await movement(screen, "Mercado").getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByText("¿Eliminar este gasto? El monto vuelve a su sobre.").waitFor();
		await dialog.getByRole("button", "Eliminar").doubleTap();

		await expect(dialog).toBeHidden();
		await expect(movement(screen, "Taxi")).toHaveCount(1);
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 380.00 de S/ 400.00");
	});

	test("arrepentirse de eliminar lo deja igual", async ({ screen }) => {
		await movement(screen, "Mercado").getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByRole("button", "Cancelar").tap();
		await dialog.getByRole("button", "Guardar").tap();
		await dialog.waitFor({ state: "hidden" });

		await expect(movement(screen, "Mercado")).toContainText("− S/ 100.00");
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 280.00 de S/ 400.00");
	});
});
