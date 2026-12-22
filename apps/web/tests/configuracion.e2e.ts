import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { accept, envelope, startFirstDay, todayNumber } from "./support";

test.describe("configuración", () => {
	const income = "¿Cuánto ganas?";
	const today = "¿Cuánto tienes hoy?";

	test("reparte lo que hay hoy en 50, 30 y 20", async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });

		await expect(screen.getByText(todayNumber(64_000))).toBeVisible();
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 400.00 de S/ 400.00");
		await expect(envelope(screen, "Gustos")).toContainText("S/ 240.00 de S/ 240.00");
		await expect(envelope(screen, "Ahorro")).toContainText("S/ 160.00 de S/ 160.00");
	});

	test("lo configurado sigue ahí al recargar", async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });

		await browser.reload();

		await expect(screen.getByRole("heading", "Hola, Lucía")).toBeVisible();
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 400.00 de S/ 400.00");
	});

	test.each(["", "   "])("el nombre «%s» no pasa", async (name, { app, browser, screen }) => {
		await accept({ app, browser, screen });

		await screen.getByLabel("Tu nombre").fill(name);
		await screen.getByLabel(income).fill("2500");
		await screen.getByRole("button", "Continuar").tap();

		await expect(screen.getByText("Escribe tu nombre.")).toBeVisible();
		await expect(screen.getByRole("heading", income)).toBeVisible();
	});

	test("un monto que no es un número no pasa de pregunta", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });
		await screen.getByLabel("Tu nombre").fill("Lucía");

		for (const amount of ["", "-5", "12.345", "1e5", "dos mil"]) {
			await screen.getByLabel(income).fill(amount);
			await screen.getByRole("button", "Continuar").tap();
			await screen.getByText("Revisa el monto.").waitFor();
		}

		await expect(screen.getByRole("heading", income)).toBeVisible();
	});

	test("más de un millón no pasa en ninguna pregunta", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });
		await screen.getByLabel("Tu nombre").fill("Lucía");
		await screen.getByLabel(income).fill("1000000.01");
		await screen.getByRole("button", "Continuar").tap();
		await screen.getByText("El monto máximo es S/ 1 000 000").waitFor();
		await screen.getByLabel(income).fill("1000000");
		await screen.getByRole("button", "Continuar").tap();

		await screen.getByLabel(today).fill("1000000.01");
		await screen.getByRole("button", "Empezar").tap();

		await expect(screen.getByText("El monto máximo es S/ 1 000 000")).toBeVisible();
	});

	test("empezar sin dinero deja los sobres en cero", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });
		await screen.getByLabel("Tu nombre").fill("Lucía");
		await screen.getByLabel(income).fill("2500");
		await screen.getByRole("button", "Continuar").tap();

		await screen.getByLabel(today).fill("0");
		await screen.getByRole("button", "Empezar").tap();

		await expect(screen.getByRole("heading", "Hola, Lucía")).toBeVisible();
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 0.00 de S/ 0.00");
		await expect(envelope(screen, "Ahorro")).toContainText("S/ 0.00 de S/ 0.00");
	});

	test("volver conserva lo que se ganaba", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });
		await screen.getByLabel("Tu nombre").fill("Lucía");
		await screen.getByLabel(income).fill("2500");
		await screen.getByRole("button", "Continuar").tap();

		await screen.getByRole("button", "Volver").tap();

		await expect(screen.getByLabel(income)).toHaveValue("2500");
		await expect(screen.getByLabel("Tu nombre")).toHaveValue("Lucía");
	});

	test("doble clic en «Empezar» no duplica lo que hay hoy", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });
		await screen.getByLabel("Tu nombre").fill("Lucía");
		await screen.getByLabel(income).fill("2500");
		await screen.getByRole("button", "Continuar").tap();
		await screen.getByLabel(today).fill("800");

		await screen.getByRole("button", "Empezar").doubleTap();

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 400.00 de S/ 400.00");
		await expect(screen.getByText("+ S/ 800.00")).toHaveCount(1);
	});
});
