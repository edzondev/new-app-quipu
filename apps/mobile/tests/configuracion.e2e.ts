import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { expectEnvelopes, setUp, startFirstDay, typeAmounts } from "./support";

// Configuración y Tu reparto: lo que ganas y tienes llega bien repartido a Inicio. «Todo en una frase»
// needs a phrase played into the emulator's microphone.
test.describe("Configuración", { tags: ["configuracion"] }, () => {
	test("Los montos se reparten en los tres sobres y llegan a Inicio", async ({ app, screen }) => {
		await setUp({ app, screen });
		await typeAmounts({ screen }, "2500", "800");
		// Tu reparto splits what you earn; Inicio, what you have today.
		await screen.getByText("S/ 1,250.00").waitFor();
		await screen.getByText("S/ 750.00").waitFor();
		await screen.getByText("S/ 500.00").waitFor();

		await screen.getByText("Empezar").tap();

		await screen.getByRole("tab", "Inicio").waitFor();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "240.00", savings: "160.00" });
		await screen.scrollTo("bottom");
		await expect(screen.getByRole("button", "Ingreso, S/ 800.00")).toBeVisible();
	});

	test("Los montos vacíos o en cero avisan y no siguen", async ({ app, screen }) => {
		await setUp({ app, screen });
		await screen.getByRole("button", "Escribir").tap();
		await screen.getByText("Confirmar").tap();
		await expect(screen.getByText("Escribe un monto.")).toHaveCount(2);

		await screen.getByRole("textbox", "Ganas por ciclo").fill("0");
		await screen.getByRole("textbox", "Tienes hoy").fill("800");
		await screen.getByText("Confirmar").tap();

		await expect(screen.getByText("Revisa el monto.")).toBeVisible();
		await expect(screen.getByText("Escríbelo")).toBeVisible();
	});

	test("Un ingreso sobre el máximo no se guarda", async ({ app, screen }) => {
		await setUp({ app, screen });
		await typeAmounts({ screen }, "2000000", "800");

		await screen.getByText("Empezar").tap();

		await expect(screen.getByText(/^El monto máximo es/)).toBeVisible({ timeout: 20_000 });
		await expect(screen.getByText("Empezar")).toBeVisible();
	});

	test("Sin dinero hoy todo empieza vacío", async ({ app, screen }) => {
		await startFirstDay({ app, screen }, { today: "0" });
		await screen.getByText("Sin saldo").first().waitFor();
		await screen.scrollUntilVisible(screen.getByText(/^Aún no anotas nada hoy/));
		await screen.getByRole("tab", "Movimientos").tap();
		await screen.getByText("Aún no hay movimientos en este ciclo.").waitFor();

		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Exportar mis datos").tap();

		await expect(screen.getByText("Aún no tienes movimientos para exportar.")).toBeVisible({
			timeout: 20_000,
		});
	});
});
