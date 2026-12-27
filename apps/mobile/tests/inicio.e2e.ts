import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { look, name, startFirstDay, startWithSpends, top, writeSpend } from "./support";

// Pantallas «03 · Inicio» del diseño: Inicio, Primer día, Sin conexión y Widget y atajos.
// What can be spent today, the day and what an envelope reaches depend on the date, so they are only shape.
test.describe("Inicio", { tags: ["inicio"] }, () => {
	// The device keeps its network between tests: «Sin conexión» cuts it. Airplane mode, because
	// turning off the Wi-Fi alone leaves the emulator on mobile data.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	const dock =
		"Abajo, sobre las pestañas, el botón redondeado «Hablar» con micrófono y a su lado un botón redondo de teclado, con un degradado del fondo encima. Debajo, las pestañas Inicio, Movimientos, Ahorros y Ajustes con icono, e Inicio activa, con su icono en arcilla.";
	const cycle =
		"Un cordón que cabe entero en el ancho de la pantalla, con un nudo por día del ciclo, los días pasados oscuros y hoy en arcilla, con «Día N de N» a la izquierda y «Quedan N días» (o «Queda 1 día») a la derecha.";
	const suggestion =
		"Una tarjeta «¿Para qué quieres ahorrar?» con los chips Viaje, Laptop y Emergencias y el botón de texto «Ahora no».";

	test("Inicio se ve como el diseño", async ({ app, agent, screen }) => {
		await startWithSpends({ app, screen });

		await agent.assert(
			`${top.none} Arriba solo una fila con un avatar redondo con «E» y el texto «Hola, ${name}», sin iconos ni botones. Debajo, la etiqueta en mayúsculas «PUEDES GASTAR HOY» (o «HOY TE PASASTE») y un monto muy grande en soles con «S/» pequeño y decimales más pequeños. ${cycle} ${suggestion} La sección «SOBRES» con Necesidades S/ 387.50 y Gustos S/ 208.00, cada una con su barra y «Alcanza N días» o «Alcanza todo el ciclo», y Ahorro S/ 160.00 sin barra, que puede quedar en parte bajo el degradado. ${dock}`,
			look,
		);

		await screen.scrollTo("bottom");
		await agent.assert(
			`El final de Inicio: Ahorro S/ 160.00 sin barra con «Apartado». La sección «HOY» con el botón de texto «Ver todo» a la derecha y las filas «Cine» S/ 32.00 y «Taxi» S/ 12.50 con su punto de color, e «Ingreso» con +S/ 800.00 en verde. No hay sección «Por pagar».`,
			look,
		);
	});

	test("Hoy muestra solo los 3 últimos y Ver todo lleva al resto", async ({ app, screen }) => {
		await startWithSpends({ app, screen });

		await writeSpend({ screen }, "café 9.50");

		await screen.getByText("PUEDES GASTAR HOY").waitFor();
		await screen.scrollTo("bottom");
		await screen.getByRole("button", "Café, S/ 9.50").waitFor();
		await expect(screen.getByRole("button", "Cine, S/ 32.00")).toHaveCount(1);
		await expect(screen.getByRole("button", "Taxi, S/ 12.50")).toHaveCount(1);
		await expect(screen.getByRole("button", "Ingreso, S/ 800.00")).toHaveCount(0);

		await screen.getByRole("button", "Ver todo").tap();

		await screen.getByRole("button", "Ingreso, S/ 800.00").waitFor();
	});

	test("Al volver la señal se puede anotar", async ({ app, device, screen }) => {
		await startFirstDay({ app, screen });
		await device.setAirplaneMode(true);
		await screen.getByText("Sin conexión").waitFor();

		await device.setAirplaneMode(false);
		await expect(screen.getByText("Sin conexión")).toHaveCount(0, { timeout: 30_000 });
		await writeSpend({ screen }, "taxi 12.50");

		await screen.getByText("PUEDES GASTAR HOY").waitFor();
		await screen.scrollTo("bottom");
		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
	});

	test("Primer día se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });

		await agent.assert(
			`${top.none} Arriba el avatar con «E» y «Hola, ${name}». «PUEDES GASTAR HOY» con un monto en soles. ${cycle} ${suggestion} «SOBRES» con Necesidades S/ 400.00 y Gustos S/ 240.00, ambas con la barra llena y «Alcanza todo el ciclo», y Ahorro S/ 160.00, que puede quedar en parte bajo el degradado. ${dock}`,
			look,
		);

		await screen.scrollTo("bottom");
		await agent.assert(
			`El final de Inicio: Ahorro S/ 160.00 «Apartado». No hay sección «Por pagar». «HOY» con una sola fila, «Ingreso» con +S/ 800.00 en verde.`,
			look,
		);
	});

	test("Sin conexión se ve como el diseño", async ({ app, device, agent, screen }) => {
		await startFirstDay({ app, screen });

		await device.setAirplaneMode(true);

		await screen.getByText("Sin conexión").waitFor();
		await agent.assert(
			`${top.none} Igual que Inicio, con sus montos, y en la fila de arriba, después de «Hola, ${name}», una pastilla ámbar con un icono de wifi tachado y el texto «Sin conexión», que no es un botón.`,
			look,
		);
	});

	test("Widget y atajos se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });

		await agent.act(
			"Ve a la pantalla de inicio de Android y mantén presionado el icono de Quipu para abrir sus atajos",
		);

		await agent.assert(
			"Sobre el icono de Quipu (una hoja) aparece el menú de atajos con «Registrar por voz» con micrófono y «Escribir un gasto» con teclado.",
			look,
		);
	});
});
