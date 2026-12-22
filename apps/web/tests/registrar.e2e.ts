import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { envelope, fillSpend, movement, open, spend, startFirstDay, todayNumber } from "./support";

test.describe("registrar", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
	});

	const first = "Mercado";
	const second = "Taxi";

	test("un gasto sale de su sobre y baja el número de hoy", async ({ screen }) => {
		await spend(screen, { amount: "12.50", note: second, from: "Gustos" });

		await expect(envelope(screen, "Gustos")).toContainText("S/ 227.50 de S/ 240.00");
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 400.00 de S/ 400.00");
		await expect(screen.getByText(todayNumber(64_000, 1_250))).toBeVisible();
	});

	test("tres gastos distintos se suman", async ({ app, browser, screen }) => {
		await spend(screen, { amount: "0.01", note: "Moneda" });
		await spend(screen, { amount: "99.99", note: first });
		await spend(screen, { amount: "12,50", note: second });

		await open({ app, browser }, "/movements");

		await expect(screen.getByRole("listitem")).toHaveText([
			/Taxi.*− S\/ 12\.50/,
			/Mercado.*− S\/ 99\.99/,
			/Moneda.*− S\/ 0\.01/,
			/Ingreso.*\+ S\/ 800\.00/,
		]);
		await expect(
			screen.getByText(`4 movimientos en este ciclo · Te queda hoy ${todayNumber(64_000, 11_250)}`),
		).toBeVisible();
	});

	test("un monto que no vale no se guarda", async ({ app, browser, screen }) => {
		const dialog = await fillSpend(screen, { amount: "", note: second });

		for (const [amount, message] of [
			["", "Escribe un monto."],
			["0", "Escribe un monto."],
			["-5", "Escribe un monto."],
			["doce", "Escribe un monto."],
			["12.345", "El monto admite como máximo 2 decimales."],
			["1000000.01", "El monto máximo es S/ 1 000 000"],
		]) {
			await dialog.getByLabel("Monto").fill(amount);
			await dialog.getByRole("button", "Guardar gasto").tap();
			await dialog.getByText(message).waitFor();
		}
		await open({ app, browser }, "/movements");

		await expect(screen.getByText(/^1 movimiento en este ciclo/)).toBeVisible();
		await expect(movement(screen, second)).toHaveCount(0);
	});

	test("después de un monto rechazado, el corregido se guarda una vez", async ({ screen }) => {
		const dialog = await fillSpend(screen, { amount: "0", note: second });
		await dialog.getByRole("button", "Guardar gasto").tap();
		await dialog.getByText("Escribe un monto.").waitFor();

		await dialog.getByLabel("Monto").fill("12.50");
		await dialog.getByRole("button", "Guardar gasto").tap();

		await expect(movement(screen, second)).toHaveCount(1);
		await expect(envelope(screen, "Necesidades")).toContainText("S/ 387.50 de S/ 400.00");
	});

	test("doble clic en «Guardar gasto» lo guarda una vez", async ({ screen }) => {
		const dialog = await fillSpend(screen, { amount: "10", note: second });

		await dialog.getByRole("button", "Guardar gasto").doubleTap();
		await dialog.waitFor({ state: "hidden" });

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 390.00 de S/ 400.00");
		await expect(movement(screen, second)).toHaveCount(1);
	});

	test("dos Enter seguidos lo guardan una vez", async ({ browser, screen }) => {
		const dialog = await fillSpend(screen, { amount: "10", note: second });
		await dialog.getByLabel("Monto").focus();

		await browser.keyboard.press("Enter");
		await browser.keyboard.press("Enter");
		await dialog.waitFor({ state: "hidden" });

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 390.00 de S/ 400.00");
		await expect(movement(screen, second)).toHaveCount(1);
	});

	test("gastar más de lo que hay avisa y lo cuenta como pasado", async ({ screen }) => {
		const dialog = await fillSpend(screen, { amount: "240.01", note: second, from: "Gustos" });
		await dialog.getByText("Supera lo que queda en Gustos (S/ 240.00)").waitFor();

		await dialog.getByRole("button", "Guardar gasto").tap();

		await expect(envelope(screen, "Gustos")).toContainText("Te pasaste por S/ 0.01");
		await expect(screen.getByText("S/ 0.00", { exact: true })).toBeVisible();
	});

	test("el concepto se muestra tal como se escribió", async ({ screen }) => {
		const note = "<b>Pan</b> & café 🥐 «ñandú» 'x' \"y\"";

		await spend(screen, { amount: "5", note });

		await expect(movement(screen, note)).toContainText("− S/ 5.00");
	});

	test("cerrar sin guardar no deja nada escrito", async ({ browser, screen }) => {
		const dialog = await fillSpend(screen, { amount: "50", note: second });

		await browser.keyboard.press("Escape");
		await dialog.waitFor({ state: "hidden" });
		await screen.getByRole("button", "+ Registrar").tap();

		await expect(dialog.getByLabel("Monto")).toHaveValue("");
	});
});
