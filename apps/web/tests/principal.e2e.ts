import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { accept, envelope, fillSpend, movement, spend, startFirstDay } from "./support";

// The only tests that use the model: the agent finds its own way and judges how the screens look.
test.describe("flujo principal", { tags: ["agente"] }, () => {
	const look = { vision: true };
	const tidy =
		"No hay textos encimados ni palabras cortadas con «…», y todo se lee bien sobre su fondo. Lo que sigue al bajar no cuenta como cortado.";

	test("una persona nueva configura su dinero y anota su primer gasto", async ({
		app,
		agent,
		browser,
		screen,
	}) => {
		await accept({ app, browser, screen });
		await agent.act(
			"Completa la configuración: el nombre es {name}, gana {income} y hoy tiene {today}. Termina en Inicio.",
			{ params: { name: "Lucía", income: "2500", today: "800" } },
		);
		await screen.getByRole("heading", "Hola, Lucía").waitFor();

		await agent.act(
			"Registra un gasto de {amount} que sale de Gustos, con el concepto {note} en «Más detalles», y guárdalo",
			{ params: { amount: "32", note: "Cine" } },
		);

		await expect(movement(screen, "Cine")).toContainText("Gustos · hoy − S/ 32.00");
		await expect(envelope(screen, "Gustos")).toContainText("S/ 208.00 de S/ 240.00");
	});

	test("Inicio se lee bien en un teléfono", async ({ app, agent, browser, screen }) => {
		await browser.setViewport({ width: 360, height: 740 });
		await startFirstDay({ app, browser, screen });
		await spend(screen, { amount: "32", note: "Cine", from: "Gustos" });

		await agent.assert(
			`Inicio saluda a Lucía y muestra en grande cuánto puede gastar hoy, sus sobres Necesidades, Gustos y Ahorro con su barra, y el gasto Cine de S/ 32.00. ${tidy}`,
			look,
		);
	});

	test("Inicio se lee bien en oscuro", async ({ app, agent, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
		await spend(screen, { amount: "32", note: "Cine", from: "Gustos" });
		await screen.getByRole("button", "Cuenta").tap();
		await screen.getByRole("menuitemradio", "Oscuro").tap();
		await browser.keyboard.press("Escape");
		await screen.getByRole("menu").waitFor({ state: "hidden" });

		await agent.assert(
			`Inicio tiene fondo oscuro y texto claro, con los tres sobres y el gasto Cine de S/ 32.00. ${tidy}`,
			look,
		);
	});

	test("un error se muestra en ámbar, junto a su campo", async ({
		app,
		agent,
		browser,
		screen,
	}) => {
		await startFirstDay({ app, browser, screen });
		const dialog = await fillSpend(screen, { amount: "0", note: "Cine" });
		await dialog.getByRole("button", "Guardar gasto").tap();
		await dialog.getByText("Escribe un monto.").waitFor();

		await agent.assert(
			`La ventana «Registrar» sigue abierta y debajo del monto dice «Escribe un monto.» en ámbar o marrón anaranjado, no en rojo, sin avisos flotantes. ${tidy}`,
			look,
		);
	});
});
