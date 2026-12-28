import { test } from "@e2e-dev/mobile";
import { expect, type TestFixtures } from "e2e";
import { expectEnvelopes, startWithSpends } from "./support";

// Movimientos: filtrar, editar y eliminar, y que cada cambio llegue a los sobres. Taxi is the second row
// on purpose: an app that always changed the first one would fail here.
test.describe("Movimientos", { tags: ["movimientos"] }, () => {
	const taxi = "Taxi, S/ 12.50";
	const cine = "Cine, S/ 32.00";

	/** Across the whole row: a swipe on the name alone is too short to open it. */
	async function swipeTaxi({ screen }: Pick<TestFixtures, "screen">) {
		const row = await screen.getByText("Taxi").boundingBox();
		if (!row) throw new Error("Taxi is not on the screen");
		const y = row.y + row.height / 2;
		await screen.swipe({ from: { x: "85%", y }, to: { x: "20%", y } });
		await screen.getByText("¿Eliminar este movimiento?").waitFor();
	}

	test.beforeEach(async ({ app, screen }) => {
		await startWithSpends({ app, screen });
		await screen.getByRole("tab", "Movimientos").tap();
		await screen.getByRole("button", taxi).waitFor();
	});

	test("Los filtros muestran solo su sobre", async ({ screen }) => {
		await screen.getByRole("button", "Gustos").tap();
		await screen.getByRole("button", taxi).waitFor({ state: "hidden" });
		await expect(screen.getByRole("button", cine)).toBeVisible();

		await screen.getByRole("button", "Ahorro").tap();

		await expect(screen.getByText("Nada en este sobre todavía.")).toBeVisible();
		await expect(screen.getByRole("button", cine)).toHaveCount(0);
	});

	test("Editar el monto y el sobre mueve los saldos", async ({ screen }) => {
		await screen.getByRole("button", taxi).tap();
		await screen.getByRole("radio", "Gustos").tap();
		await screen.getByRole("textbox", "Monto").fill("15");

		await screen.getByText("Guardar").tap();

		await expect(screen.getByRole("button", "Taxi, S/ 15.00")).toBeVisible({ timeout: 20_000 });
		await expect(screen.getByRole("button", cine)).toBeVisible();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "193.00", savings: "160.00" });
	});

	test("Un monto vacío o en cero no se guarda", async ({ device, screen }) => {
		await screen.getByRole("button", taxi).tap();
		const amount = screen.getByRole("textbox", "Monto");
		await amount.clear();
		await screen.getByText("Guardar").tap();
		await screen.getByText("Escribe un monto.").waitFor();

		await amount.fill("0");
		await screen.getByText("Guardar").tap();
		await screen.getByText("Revisa el monto.").waitFor();

		await device.dismissKeyboard();
		await device.back();
		await expect(screen.getByRole("button", taxi)).toBeVisible();
	});

	test("No se aparta más de lo que hay en Ahorro", async ({ screen }) => {
		await screen.getByRole("button", taxi).tap();
		await screen.getByRole("radio", "Ahorro").tap();
		await screen.getByRole("textbox", "Monto").fill("500");
		await screen.getByText("Guardar").tap();
		await screen.getByText("Solo tienes S/ 160.00 para este ahorro. Baja el monto.").waitFor();

		await screen.getByRole("textbox", "Monto").fill("100");
		await screen.getByText("Guardar").tap();

		await expect(screen.getByRole("button", "Taxi, S/ 100.00")).toBeVisible({ timeout: 20_000 });
		// The S/ 100 stay in Ahorro: only Necesidades gets its S/ 12.50 back.
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "208.00", savings: "160.00" });
	});

	test("Corregir el ingreso reparte otra vez los sobres", async ({ screen }) => {
		await screen.getByRole("button", "Ingreso, S/ 800.00").tap();
		await screen.getByRole("textbox", "Monto").fill("1000");

		await screen.getByText("Guardar").tap();

		await expect(screen.getByRole("button", "Ingreso, S/ 1,000.00")).toBeVisible({
			timeout: 20_000,
		});
		await expectEnvelopes({ screen }, { needs: "487.50", wants: "268.00", savings: "200.00" });
	});

	test("Eliminar pregunta antes y devuelve el dinero a su sobre", async ({ screen }) => {
		await swipeTaxi({ screen });
		await screen.getByText("Cancelar").tap();
		await screen.getByRole("button", taxi).waitFor();

		await swipeTaxi({ screen });
		await screen.getByText("Eliminar").tap();

		await screen.getByText("Taxi eliminado").waitFor();
		await expect(screen.getByRole("button", taxi)).toHaveCount(0);
		await expect(screen.getByRole("button", cine)).toBeVisible();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "208.00", savings: "160.00" });
	});

	test("Deshacer devuelve el movimiento eliminado", async ({ screen }) => {
		await swipeTaxi({ screen });
		await screen.getByText("Eliminar").tap();
		await screen.getByText("Taxi eliminado").waitFor();

		await screen.getByText("Deshacer").tap();

		await expect(screen.getByRole("button", taxi)).toBeVisible({ timeout: 20_000 });
		await expectEnvelopes({ screen }, { needs: "387.50", wants: "208.00", savings: "160.00" });
	});
});
