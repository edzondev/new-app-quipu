import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { expectEnvelopes, look, noticeGone, startFirstDay, typeLine, writeSpend } from "./support";

// Escribir: lo que se escribe se guarda en su sobre, y lo que no se puede anotar lo dice y no guarda
// nada. Las preguntas también salen de una línea escrita.
test.describe("Escribir", { tags: ["escribir"] }, () => {
	const untouched = { needs: "400.00", wants: "240.00", savings: "160.00" };

	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
	});

	test("Un gasto baja solo su sobre y queda en Movimientos", async ({ screen }) => {
		await writeSpend({ screen }, "18.50 tambo gustos", "Anotado: S/ 18.50 en Gustos");

		await expectEnvelopes({ screen }, { ...untouched, wants: "221.50" });
		await screen.getByRole("tab", "Movimientos").tap();
		await expect(screen.getByRole("button", "Tambo, S/ 18.50")).toBeVisible();
	});

	test("El sobre se puede cambiar antes de guardar", async ({ screen }) => {
		await typeLine({ screen }, "taxi 12.50");
		await screen.getByRole("radio", "Gustos").tap();

		await screen.getByText("Guardar").tap();

		await noticeGone({ screen }, "Anotado: S/ 12.50 en Gustos");
		await expectEnvelopes({ screen }, { ...untouched, wants: "227.50" });
	});

	test("Varios gastos se corrigen y se guardan juntos", async ({ device, screen }) => {
		await typeLine({ screen }, "Taxi 12.50, menú 15 y 8 de pasaje");
		await screen.getByText("S/ 35.50").waitFor();
		await screen.getByRole("textbox", "Monto de Menú").fill("16");
		await screen.getByText("S/ 36.50").waitFor();
		await device.dismissKeyboard();

		await screen.getByText("Guardar todo").tap();

		await noticeGone({ screen }, "3 gastos anotados");
		await expectEnvelopes({ screen }, { ...untouched, needs: "363.50" });
	});

	test("Un gasto sin monto avisa, y al completarlo se guarda", async ({ screen }) => {
		await typeLine({ screen }, "taxi 12 y pasaje");
		await screen.getByText("Falta el monto de Pasaje.").waitFor();

		await screen.getByRole("textbox").fill("taxi 12 y pasaje 4");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Guardar todo").tap();

		await noticeGone({ screen }, "2 gastos anotados");
		await expectEnvelopes({ screen }, { ...untouched, needs: "384.00" });
	});

	test("Lo que no es un gasto lo dice y no guarda nada", async ({ screen }) => {
		await typeLine({ screen }, "me pagaron 500");
		await screen.getByText("Aquí solo anotas gastos. El ingreso anótalo con Hablar.").waitFor();
		// Nothing to note: the examples come back.
		await screen.getByRole("textbox").fill("hola");
		await screen.getByText("Continuar").tap();
		await screen.getByText(/^Monto, qué fue y/).waitFor();

		await screen.getByRole("textbox").fill("¿cuánto debo?");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Eso aún no lo respondo").waitFor();
		await screen.getByText("Listo").tap();

		await expectEnvelopes({ screen }, untouched);
		await screen.getByRole("tab", "Movimientos").tap();
		await expect(screen.getByRole("button", "Ingreso, S/ 800.00")).toBeVisible();
		await expect(screen.getByRole("button", "Ingreso, S/ 500.00")).toHaveCount(0);
	});

	test("Las preguntas se responden con tus movimientos", async ({ agent, screen }) => {
		await writeSpend({ screen }, "cine 32", "Anotado: S/ 32.00 en Gustos");

		await typeLine({ screen }, "¿cuánto me queda?");
		await screen.getByText("Listo").waitFor();
		await agent.assert(
			"La hoja responde «¿cuánto me queda?»: «TE QUEDA», el monto grande S/ 608.00, Necesidades S/ 400.00 y Gustos S/ 208.00.",
			look,
		);
		await screen.getByText("Listo").tap();

		await typeLine({ screen }, "¿cuánto gasté en gustos?");
		await screen.getByText("Listo").waitFor();
		await agent.assert(
			"La hoja responde «¿cuánto gasté en gustos?»: «GUSTOS · ESTE CICLO», el monto grande S/ 32.00 y debajo que es 1 gasto, con S/ 32.00 en promedio.",
			look,
		);
	});

	test("La cuarta pregunta del mes ofrece Quipu Plus", async ({ screen }) => {
		for (let asked = 0; asked < 3; asked++) {
			await typeLine({ screen }, "¿cuánto me queda?");
			await screen.getByText("Listo").tap();
			await screen.getByText("Listo").waitFor({ state: "hidden" });
		}
		await typeLine({ screen }, "¿cuánto me queda?");
		await screen.getByText("Ya usaste tus 3 preguntas del mes").waitFor();

		await screen.getByText("Ver Quipu Plus").tap();

		await expect(screen.getByText("Más control, el mismo esfuerzo.")).toBeVisible();
		await screen.getByRole("button", "Cerrar").tap();
		await expect(screen.getByRole("tab", "Inicio")).toBeVisible();
	});
});
