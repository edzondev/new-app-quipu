import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { expectEnvelopes, startFirstDay, startWithSpends, writeSpend } from "./support";

// Inicio: lo de hoy, cuando te pasas y cuando se va la señal.
test.describe("Inicio", { tags: ["inicio"] }, () => {
	// The device keeps its network between tests. Airplane mode, because turning off the Wi-Fi alone
	// leaves the emulator on mobile data.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	test("Hoy muestra solo los 3 últimos y Ver todo lleva al resto", async ({ app, screen }) => {
		await startWithSpends({ app, screen });
		await writeSpend({ screen }, "café 9.50", "Anotado: S/ 9.50 en Gustos");
		await screen.scrollTo("bottom");
		await screen.getByRole("button", "Café, S/ 9.50").waitFor();
		await screen.getByRole("button", "Cine, S/ 32.00").waitFor();
		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
		await expect(screen.getByRole("button", "Ingreso, S/ 800.00")).toHaveCount(0);

		await screen.getByRole("button", "Ver todo").tap();

		await expect(screen.getByRole("button", "Ingreso, S/ 800.00")).toBeVisible();
	});

	test("Gastar más de lo que hay avisa que te pasaste", async ({ app, screen }) => {
		await startFirstDay({ app, screen });

		await writeSpend({ screen }, "cine 700", "Anotado: S/ 700.00 en Gustos");

		await expect(screen.getByText(/^hoy te pasaste$/i)).toBeVisible();
		await expect(screen.getByText("Sin saldo")).toBeVisible();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "-460.00", savings: "160.00" });
	});

	test("Sin conexión no se guarda nada, y al volver sí", async ({ app, device, screen }) => {
		await startFirstDay({ app, screen });
		await device.setAirplaneMode(true);
		await screen.getByText("Sin conexión").waitFor();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Inténtalo cuando vuelva.").waitFor();
		await screen.getByText("Listo").tap();
		await screen.getByRole("button", "Escribir un gasto").tap();
		await screen.getByRole("textbox").fill("taxi 12.50");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Sin conexión. Inténtalo cuando vuelva.").waitFor();
		await device.dismissKeyboard();
		await device.back();

		await device.setAirplaneMode(false);
		await expect(screen.getByText("Sin conexión")).toHaveCount(0, { timeout: 30_000 });
		await writeSpend({ screen }, "taxi 12.50", "Anotado: S/ 12.50 en Necesidades");

		// Once, not twice: what was typed without a connection was not kept.
		await expectEnvelopes({ screen }, { needs: "387.50", wants: "240.00", savings: "160.00" });
	});
});
