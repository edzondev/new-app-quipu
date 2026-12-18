import { test } from "@e2e-dev/mobile";
import { look, lookAll, signIn, top } from "./support";

// Pantallas «Movimientos» del diseño: la lista, Eliminado con Deshacer y Editar movimiento.
test.describe("Movimientos", { tags: ["movimientos"] }, () => {
	const tabs =
		"Abajo, el botón «Hablar» con su botón de teclado y, debajo, las pestañas con Movimientos activa, con su icono en arcilla.";

	test("Movimientos se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Movimientos").tap();

		await screen.getByText("Mercado").waitFor();
		await agent.assert(
			`${top.none} Arriba solo el título «Movimientos». Una fila de chips de filtro: «Todos» activo (fondo oscuro), «● Necesidades», «● Gustos» y «● Ahorro». Grupos por día con el nombre del día a la izquierda y el total a la derecha: «HOY» S/ 22.00 con Café S/ 9.50 y Taxi S/ 12.50; «AYER» S/ 53.00 con Cine S/ 32.00, Combi S/ 2.50 y Tambo S/ 18.50; y un tercer día S/ 81.10 con Mercado S/ 64.20 y Spotify S/ 16.90. Cada fila con el punto de color de su sobre. Debajo, «Desliza un movimiento a la izquierda para eliminarlo. Tócalo para editar.». ${tabs}`,
			lookAll,
		);
	});

	test("Eliminado con Deshacer se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Movimientos").tap();

		// Across the whole row: a swipe on the name alone is too short to open it.
		const row = await screen.getByText("Café").boundingBox();
		if (!row) throw new Error("Café is not on the screen");
		const y = row.y + row.height / 2;
		await screen.swipe({ from: { x: "85%", y }, to: { x: "20%", y } });
		await screen.getByText("¿Eliminar este movimiento?").waitFor();
		await screen.getByText("Eliminar").tap();

		await screen.getByText("Café eliminado").waitFor();
		await agent.assert(
			`${top.none} La fila Café ya no está: «HOY» muestra S/ 12.50 solo con Taxi. Sobre el botón «Hablar» flota un aviso «Café eliminado» con el botón «Deshacer». ${tabs}`,
			look,
		);
	});

	test("Editar movimiento se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Movimientos").tap();

		await screen.getByText("Taxi").tap();

		await screen.getByText("Eliminar").waitFor();
		await agent.assert(
			`${top.sheet} Una hoja alta sobre Movimientos. «GASTO», el monto editable «S/ 12.50», el concepto editable «Taxi» y un control segmentado Necesidades | Gustos | Ahorro con Necesidades elegido, sin textos encimados. Abajo, el botón principal «Guardar» y el botón de texto «Eliminar» en ámbar, no en rojo.`,
			look,
		);
	});
});
