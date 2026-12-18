import { test } from "@e2e-dev/mobile";
import { look, lookAll, signIn, top } from "./support";

// Pantallas «Ahorros» del diseño: Ahorros, Meta, Eliminar meta y Nueva meta.
test.describe("Ahorros", { tags: ["ahorros"] }, () => {
	test("Ahorros se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();

		await screen.getByText("Viaje a Cusco").waitFor();
		await agent.assert(
			`${top.none} Arriba solo el título «Ahorros». Una tarjeta con «AHORRO GENERAL», S/ 720.00 y «Lo que apartas cada ciclo llega aquí. Pásalo a tus metas cuando quieras.». La sección «METAS» con S/ 1,090.00 a la derecha. Tres metas, cada una con nombre, monto y chevrón, una barra verde y «de … · %» debajo: Viaje a Cusco S/ 340.00 «de S/ 1,200.00 · 28%»; Laptop S/ 600.00 «de S/ 2,400.00 · 25%»; Curso de inglés S/ 150.00 «de S/ 450.00 · 33%». Un botón con borde «+ Nueva meta», más bajo que un botón principal. Abajo, el botón «Hablar» con su botón de teclado y las pestañas con Ahorros activa, con su icono en arcilla.`,
			lookAll,
		);
	});

	test("Meta se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();

		await screen.getByText("Viaje a Cusco").tap();

		await screen.getByText("Eliminar meta").waitFor();
		await agent.assert(
			`${top.sheet} El título «Viaje a Cusco», «S/ 340.00 de S/ 1,200.00», una barra verde grande y «28% · te faltan S/ 860.00». La etiqueta «APORTAR DESDE AHORRO GENERAL · S/ 720.00» y los chips «+ S/ 20», «+ S/ 50» y «+ S/ 100». Abajo, el botón principal «Listo» y el botón de texto «Eliminar meta» en ámbar, no en rojo.`,
			look,
		);
	});

	test("Eliminar meta se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();
		await screen.getByText("Viaje a Cusco").tap();

		await screen.getByText("Eliminar meta").tap();

		await screen.getByText("Cancelar").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Eliminar Viaje a Cusco?» y «Tiene S/ 340.00. ¿A dónde lo pasamos?». Dos opciones de radio: «Pasar a Ahorro general» «Sigue apartado para otra meta», elegida; y «Pasar a lo que puedes gastar» «Se suma a Gustos». Abajo, el botón principal «Eliminar meta» en ámbar, no en rojo, y el botón de texto «Cancelar».`,
			look,
		);
	});

	test("Nueva meta se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();

		await screen.getByText("Nueva meta").tap();

		await screen.getByText("Crear meta").waitFor();
		await agent.assert(
			`${top.sheet} El título «Nueva meta», el campo «¿Para qué?» con «Ej.: Viaje a Cusco» de ejemplo, el campo «¿Cuánto necesitas?» con «S/ 0.00» de ejemplo y el botón principal «Crear meta».`,
			look,
		);
	});
});
