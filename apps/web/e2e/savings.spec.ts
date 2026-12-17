import { expect, test } from "@playwright/test";
import { open } from "./support/open";
test("aportar y borrar una meta deja el ahorro libre", async ({ page }) => {
	await open(page, "/savings");
	await page.getByRole("button", { name: /Crear meta|Nueva meta/ }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByPlaceholder("ej. Viaje a Cusco").fill("Cusco");
	await dialog.getByLabel("Meta", { exact: true }).fill("100");
	await dialog.getByRole("button", { name: "Crear meta" }).click();
	const card = page.getByRole("article").filter({ hasText: "Cusco" });
	await card.getByRole("button", { name: /Aportar/ }).click();
	await dialog.getByLabel("Monto").fill("50");
	await dialog.getByRole("button", { name: "Aportar" }).click();
	await expect(card).toContainText("50.00");
	await card.getByRole("button", { name: "Editar meta" }).click();
	await dialog.getByRole("button", { name: "Borrar meta" }).click();
	await page
		.getByRole("alertdialog")
		.getByRole("button", { name: /Borrar/ })
		.click();
	await expect(page.getByText("Ahorro libre · S/ 50.00")).toBeVisible();
});
