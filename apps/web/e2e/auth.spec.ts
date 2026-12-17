import { expect, test } from "@playwright/test";
import { open } from "./support/open";

test.use({ storageState: { cookies: [], origins: [] } });

// `for` and not `map`: each iteration registers a test, and each route must fail on its own.
for (const path of ["/", "/settings", "/home", "/movements", "/savings", "/onboarding"]) {
	test(`sin sesión, ${path} lleva a /sign-in`, async ({ page }) => {
		await open(page, path);
		await expect(page).toHaveURL((url) => url.pathname === "/sign-in");
	});
}

test("eliminar cuenta solicita iniciar sesión y conserva el destino", async ({ page }) => {
	await open(page, "/eliminar-cuenta");
	await page.getByRole("link", { name: "Iniciar sesión para eliminar mi cuenta" }).click();
	await expect(page).toHaveURL(
		(url) => url.pathname === "/sign-in" && url.searchParams.get("redirect") === "/eliminar-cuenta",
	);
	await expect(page.getByLabel("Correo")).toBeVisible();
});
