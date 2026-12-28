import { test } from "@e2e-dev/mobile";
import type { TestFixtures } from "e2e";
import { look, lookAll, startWithSpends, top } from "./support";

// Pantallas «Movimientos» del diseño: la lista, Eliminado con Deshacer y Editar movimiento.
test.describe("Movimientos", { tags: ["movimientos"] }, () => {
	const tabs =
		"Abajo, el botón «Hablar» con su botón de teclado y, debajo, las pestañas con Movimientos activa, con su icono en arcilla.";

	/** Across the whole row: a swipe on the name alone is too short to open it. */
	async function swipeTaxi({ screen }: Pick<TestFixtures, "screen">) {
		const row = await screen.getByText("Taxi").boundingBox();
		if (!row) throw new Error("Taxi is not on the screen");
		const y = row.y + row.height / 2;
		await screen.swipe({ from: { x: "85%", y }, to: { x: "20%", y } });
	}

	test.beforeEach(async ({ app, screen }) => {
		await startWithSpends({ app, screen });
		await screen.getByRole("tab", "Movimientos").tap();
		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
	});

	test("Movimientos se ve como el diseño", async ({ agent }) => {
		await agent.assert(
			`${top.none} Arriba solo el título «Movimientos». Una fila de chips de filtro: «Todos» activo (fondo oscuro), «● Necesidades», «● Gustos» y «● Ahorro». Un solo grupo, «HOY», con el total S/ 44.50 a la derecha y tres filas: Cine S/ 32.00 en Gustos y Taxi S/ 12.50 en Necesidades, con el punto de color de su sobre, e «Ingreso» con +S/ 800.00 en verde. Debajo, «Desliza un movimiento a la izquierda para eliminarlo. Tócalo para editar.». ${tabs}`,
			lookAll,
		);
	});

	test("Eliminado con Deshacer se ve como el diseño", async ({ agent, screen }) => {
		await swipeTaxi({ screen });
		await screen.getByText("¿Eliminar este movimiento?").waitFor();
		await screen.getByText("Eliminar").tap();

		await screen.getByText("Taxi eliminado").waitFor();
		await agent.assert(
			`${top.none} La fila Taxi ya no está: «HOY» muestra S/ 32.00, con Cine S/ 32.00 e «Ingreso» +S/ 800.00. Sobre el botón «Hablar» flota un aviso «Taxi eliminado» con el botón «Deshacer». ${tabs}`,
			look,
		);
	});

	test("Deshacer devuelve el movimiento eliminado", async ({ agent, screen }) => {
		await swipeTaxi({ screen });
		await screen.getByText("¿Eliminar este movimiento?").waitFor();
		await screen.getByText("Eliminar").tap();
		await screen.getByText("Taxi eliminado").waitFor();

		await screen.getByText("Deshacer").tap();

		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
		await agent.assert(
			`${top.none} «HOY» muestra S/ 44.50 con Taxi S/ 12.50 en Necesidades y Cine S/ 32.00 en Gustos, una sola vez cada uno. Ya no hay ningún aviso flotante.`,
			look,
		);
	});

	test("Editar movimiento se ve como el diseño y guarda el monto", async ({ agent, screen }) => {
		await screen.getByRole("button", "Taxi, S/ 12.50").tap();

		await screen.getByText("Eliminar").waitFor();
		await agent.assert(
			`${top.sheet} Una hoja alta sobre Movimientos. «GASTO», el monto editable «S/ 12.50», el concepto editable «Taxi» y un control segmentado Necesidades | Gustos | Ahorro con Necesidades elegido, sin textos encimados. Abajo, el botón principal «Guardar» y el botón de texto «Eliminar» en ámbar, no en rojo.`,
			look,
		);

		await screen.getByRole("textbox", "Monto").fill("15");
		await screen.getByText("Guardar").tap();

		await screen.getByRole("button", "Taxi, S/ 15.00").waitFor();
	});
});
