import { test } from "@e2e-dev/mobile";
import { look, setUp, top } from "./support";

// Pantallas «02 · Configuración» del diseño: Ganas y tienes, Todo en una frase y Tu reparto.
test.describe("Configuración", { tags: ["configuracion"] }, () => {
	test("Ganas y tienes se ve como el diseño", async ({ app, agent, screen }) => {
		await setUp({ app, screen });
		await agent.assert(
			`${top.none} Arriba, la etiqueta en mayúsculas «ÚLTIMO PASO», el título «¿Cuánto ganas y cuánto tienes hoy?» y el texto «Dilo en una frase, por ejemplo: «gano 2500 y hoy tengo 800».». Un grupo de dos filas: «Ganas por ciclo» y «Tienes hoy», cada una con «S/ —» en gris. Debajo, «Lo usamos para calcular cuánto puedes gastar cada día. Puedes cambiarlo luego.». Abajo, pegados al borde, el botón redondeado «Hablar» con micrófono y a su lado un botón redondo de teclado. No hay pestañas.`,
			look,
		);
	});

	test("Todo en una frase se ve como el diseño", async ({ app, agent, screen }) => {
		await setUp({ app, screen });
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Confirmar").waitFor();
		await agent.assert(
			`${top.sheet} Una cita entre comillas «Gano dos mil quinientos y hoy tengo ochocientos». Dos filas tocables con chevrón: «Ganas por ciclo» con «S/ 2,500.00» y «Tienes hoy» con «S/ 800.00». Abajo, el botón principal «Confirmar» y debajo el botón de texto «Repetir».`,
			look,
		);
	});

	test("Escríbelo se ve como el diseño", async ({ app, agent, screen }) => {
		await setUp({ app, screen });
		await screen.getByRole("button", "Escribir").tap();

		await screen.getByText("Escríbelo").waitFor();
		await agent.assert(
			`${top.sheet} El título «Escríbelo», los campos «Ganas por ciclo» con 2500 y «Tienes hoy» con 800 ya escritos, y el botón principal «Confirmar».`,
			look,
		);
	});

	test("Tu reparto se ve como el diseño", async ({ app, agent, screen }) => {
		await setUp({ app, screen });
		await screen.getByRole("button", "Escribir").tap();
		await screen.getByRole("textbox", "Ganas por ciclo").fill("2500");
		await screen.getByRole("textbox", "Tienes hoy").fill("800");

		await screen.getByText("Confirmar").tap();

		await screen.getByText("Empezar").waitFor();
		await agent.assert(
			`${top.none} La etiqueta en mayúsculas «TU REPARTO», el título «Así se reparten tus S/ 2,500.00» y el texto «Cada vez que cobres, Quipu lo separa solo en tres sobres.». Una barra dividida en tres colores (azul 50%, naranja 30%, verde 20%). Tres filas con un punto de color, título, subtítulo y monto a la derecha: «Necesidades · 50%» «Comida, pasajes, servicios» S/ 1,250.00; «Gustos · 30%» «Salidas, antojos, suscripciones» S/ 750.00; «Ahorro · 20%» «Para tus metas» S/ 500.00. Debajo, «Puedes cambiar los porcentajes cuando quieras en Ajustes.». Abajo, pegado al borde inferior, el botón principal «Empezar».`,
			look,
		);
	});
});
