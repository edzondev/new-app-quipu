import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { addExtra, envelope, movement, startFirstDay, todayNumber } from "./support";

test.describe("ingresos extra", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
	});

	test("se reparte en los sobres sin perder el céntimo", async ({ screen }) => {
		await addExtra(screen, "100.01", "Sumar a mis sobres", "Venta");

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 450.01 de S/ 450.01");
		await expect(envelope(screen, "Gustos")).toContainText("S/ 270.00 de S/ 270.00");
		await expect(envelope(screen, "Ahorro")).toContainText("S/ 180.00 de S/ 180.00");
	});

	test("directo a Ahorro no cambia el número de hoy", async ({ screen }) => {
		await addExtra(screen, "30", "Directo a Ahorro", "Bono");

		await expect(envelope(screen, "Ahorro")).toContainText("S/ 190.00 de S/ 190.00");
		await expect(screen.getByText(todayNumber(64_000))).toBeVisible();
	});

	test("corregirlo a un céntimo y volver deja los sobres como estaban", async ({ screen }) => {
		await addExtra(screen, "100", "Sumar a mis sobres", "Venta");

		for (const amount of ["0.01", "100"]) {
			await movement(screen, "Venta").getByRole("button").tap();
			const dialog = screen.getByRole("dialog", "Registrar");
			await dialog.getByLabel("Monto").fill(amount);
			await dialog.getByRole("button", "Guardar").tap();
			await dialog.waitFor({ state: "hidden" });
		}

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 450.00 de S/ 450.00");
		await expect(envelope(screen, "Gustos")).toContainText("S/ 270.00 de S/ 270.00");
		await expect(envelope(screen, "Ahorro")).toContainText("S/ 180.00 de S/ 180.00");
	});

	test("doble clic en «Guardar ingreso» lo guarda una vez", async ({ screen }) => {
		await screen.getByRole("button", "+ Registrar").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByText("Ingreso").tap();
		await dialog.getByText("Extra").tap();
		await dialog.getByLabel("Monto").fill("100");
		await dialog.getByRole("button", "Guardar ingreso").doubleTap();
		await dialog.waitFor({ state: "hidden" });

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 450.00 de S/ 450.00");
		await expect(movement(screen, "Ingreso · Extra")).toHaveCount(1);
	});
});
