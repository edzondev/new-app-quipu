import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { open, spend, startFirstDay } from "./support";

test.describe("ajustes", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
	});

	test("arrepentirse de eliminar la cuenta la conserva", async ({ app, browser, screen }) => {
		await spend(screen, { amount: "20", note: "Taxi" });
		await open({ app, browser }, "/settings");
		await screen.getByRole("button", "Eliminar cuenta").tap();
		const dialog = screen.getByRole("dialog", "¿Eliminar tu cuenta?");
		await dialog.getByRole("button", "Cancelar").tap();
		await dialog.waitFor({ state: "hidden" });

		await open({ app, browser }, "/movements");

		await expect(screen.getByRole("listitem")).toHaveText([/Taxi/, /Ingreso/]);
	});

	test("el tema oscuro sigue al recargar", async ({ browser, screen }) => {
		await screen.getByRole("button", "Cuenta").tap();
		await screen.getByRole("menuitemradio", "Oscuro").tap();
		await screen.getByRole("menuitemradio", "Oscuro", { checked: true }).waitFor();

		await browser.reload();
		await screen.getByRole("heading", "Hola, Lucía").waitFor();

		await expect(browser).toHaveClass(browser.locator("html"), /dark/);
	});

	test("en una pantalla chica se llega a todo desde el menú", async ({ browser, screen }) => {
		await browser.setViewport({ width: 360, height: 640 });

		await screen.getByRole("button", "Menú").tap();
		await screen.getByRole("dialog", "Menú").getByRole("link", "Movimientos").tap();

		await expect(screen.getByRole("heading", "Movimientos")).toBeVisible();
		await expect(screen.getByRole("dialog", "Menú")).toBeHidden();
	});

	test("en una pantalla chica se registra igual", async ({ browser, screen }) => {
		await browser.setViewport({ width: 360, height: 640 });

		await spend(screen, { amount: "20", note: "Taxi" });

		await expect(screen.getByRole("listitem").filter({ hasText: "Taxi" })).toContainText(
			"− S/ 20.00",
		);
	});
});
