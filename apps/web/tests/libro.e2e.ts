import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydrated, open } from "./support";

test.describe("libro de reclamaciones", () => {
	test("sin cuenta, se llega desde la portada, se envía y se ve la hoja", async ({
		app,
		browser,
		screen,
	}) => {
		await open({ app, browser }, "/");
		await screen.getByRole("link", "Libro de Reclamaciones").tap();
		await screen.getByRole("heading", "Libro de Reclamaciones").waitFor();
		await hydrated(browser);

		await screen.getByLabel("Nombre completo").fill("Ana Torres Rojas");
		await screen.getByLabel("DNI o CE").fill("45678912");
		await screen.getByLabel("Correo electrónico").fill("ana@e2e.quipu.test");
		await screen.getByText("Quipu Plus").tap();
		await screen.getByLabel("Monto reclamado (opcional)").fill("12.90");
		await screen.getByLabel("Detalle").fill("Pagué y sigo en el plan gratis.");
		await screen.getByRole("button", "Enviar").tap();

		await screen.getByRole("heading", "Recibimos tu reclamo").waitFor();
		const sheet = screen.getByRole("article", "Hoja de reclamación");
		await expect(sheet).toContainText(/N\.º \d{9}-\d{4}/);
		await expect(sheet).toContainText("S/ 12.90");
		await expect(sheet).toContainText("Pagué y sigo en el plan gratis.");
	});

	test("si falta algo, lo dice en su campo y no envía", async ({ app, browser, screen }) => {
		await open({ app, browser }, "/libro-de-reclamaciones");
		await screen.getByText("Por carta").tap();
		await screen.getByRole("checkbox", "Soy menor de edad").check();
		await screen.getByRole("button", "Enviar").tap();

		await expect(screen.getByRole("alert")).toHaveText([
			"Escribe tu nombre completo.",
			"Escribe tu DNI o CE.",
			"Escribe tu domicilio.",
			"Escribe el nombre de tu padre, madre o representante.",
			"Escribe el detalle.",
		]);
		await expect(screen.getByRole("heading", "Libro de Reclamaciones")).toBeVisible();
	});
});
