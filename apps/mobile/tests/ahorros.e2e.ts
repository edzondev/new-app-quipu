import { test } from "@e2e-dev/mobile";
import { expect, type TestFixtures } from "e2e";
import { look, lookAll, startFirstDay, top } from "./support";

// Pantallas «Ahorros» del diseño: Ahorros, Meta, Eliminar meta y Nueva meta.
test.describe("Ahorros", { tags: ["ahorros"] }, () => {
	/** Ahorros with S/ 160.00 of Ahorro general and one goal, «Viaje a Cusco», still at zero. */
	async function startWithGoal({ app, screen }: Pick<TestFixtures, "app" | "screen">) {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();
		await screen.getByText("Nueva meta").tap();
		await screen.getByRole("textbox", "¿Para qué?").fill("Viaje a Cusco");
		await screen.getByRole("textbox", "¿Cuánto necesitas?").fill("1200");
		await screen.getByText("Crear meta").tap();
		await screen.getByText("Meta creada: Viaje a Cusco").waitFor();
	}

	test("Ahorros se ve como el diseño", async ({ app, agent, screen }) => {
		await startWithGoal({ app, screen });

		await agent.assert(
			`${top.none} Arriba solo el título «Ahorros». Una tarjeta con «AHORRO GENERAL», S/ 160.00 y «Lo que apartas cada ciclo llega aquí. Pásalo a tus metas cuando quieras.». La sección «METAS» con S/ 0.00 a la derecha y la meta «Viaje a Cusco» con S/ 0.00 y chevrón, una barra vacía y «de S/ 1,200.00 · 0%» debajo. Un botón con borde «+ Nueva meta», más bajo que un botón principal. Abajo, el botón «Hablar» con su botón de teclado y las pestañas con Ahorros activa, con su icono en arcilla.`,
			lookAll,
		);
	});

	test("Aportar a una meta saca de Ahorro general", async ({ app, agent, screen }) => {
		await startWithGoal({ app, screen });
		await screen.getByRole("button", "Viaje a Cusco").tap();

		await screen.getByText("+ S/ 50").tap();

		await screen.getByText("4% · te faltan S/ 1,150.00").waitFor();
		await agent.assert(
			`${top.sheet} El título «Viaje a Cusco», «S/ 50.00 de S/ 1,200.00», una barra verde grande y «4% · te faltan S/ 1,150.00». La etiqueta «APORTAR DESDE AHORRO GENERAL · S/ 110.00» y los chips «+ S/ 20», «+ S/ 50» y «+ S/ 100». Abajo, el botón principal «Listo» y el botón de texto «Eliminar meta» en ámbar, no en rojo.`,
			look,
		);
	});

	test("Eliminar meta se ve como el diseño y la quita", async ({ app, agent, screen }) => {
		await startWithGoal({ app, screen });
		await screen.getByRole("button", "Viaje a Cusco").tap();

		await screen.getByText("Eliminar meta").tap();

		await screen.getByText("Cancelar").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Eliminar Viaje a Cusco?» y «Tiene S/ 0.00. ¿A dónde lo pasamos?». Dos opciones de radio: «Pasar a Ahorro general» «Sigue apartado para otra meta», elegida; y «Pasar a lo que puedes gastar» «Se suma a Gustos». Abajo, el botón principal «Eliminar meta» en ámbar, no en rojo, y el botón de texto «Cancelar».`,
			look,
		);

		await screen.getByText("Eliminar meta").tap();

		await screen.getByText("Viaje a Cusco eliminada").waitFor();
		await expect(screen.getByRole("button", "Viaje a Cusco")).toHaveCount(0);
	});

	test("Nueva meta se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();

		await screen.getByText("Nueva meta").tap();

		await screen.getByText("Crear meta").waitFor();
		await agent.assert(
			`${top.sheet} El título «Nueva meta», el campo «¿Para qué?» con «Ej.: Viaje a Cusco» de ejemplo, el campo «¿Cuánto necesitas?» con «S/ 0.00» de ejemplo y el botón principal «Crear meta» atenuado.`,
			look,
		);
	});
});
