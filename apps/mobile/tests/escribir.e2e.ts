import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { look, startFirstDay, top } from "./support";

// Pantallas «Escribir» del diseño, y lo que también sale de una línea escrita: varios gastos, un
// ingreso, una pregunta y una regla.
test.describe("Escribir", { tags: ["escribir"] }, () => {
	const tambo = "18.50 tambo gustos";

	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();
		await screen.getByText("Escribe tu gasto").waitFor();
	});

	test("Escribir vacío se ve como el diseño", async ({ agent }) => {
		await agent.assert(
			`${top.sheet} El título «Escribe tu gasto» y una caja de texto de una línea con «Ej.: 18.50 tambo gustos» de ejemplo. Debajo, «Monto, qué fue y, si quieres, el sobre. Prueba:» y los chips «18.50 tambo gustos», «taxi 12» y «café 9.50». El botón principal «Continuar» se ve atenuado pero no desactivado.`,
			look,
		);
	});

	test("Escribir lee el gasto al tocar «Continuar» y lo guarda", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill(tambo);

		await screen.getByText("Continuar").tap();

		await screen.getByText("Tambo").waitFor();
		await agent.assert(
			`${top.sheet} La caja con «${tambo}». Debajo, «GASTO», el monto S/ 18.50, el concepto «Tambo» y un control segmentado Necesidades | Gustos | Ahorro con Gustos elegido, sin textos encimados. El botón principal «Guardar» activo.`,
			look,
		);

		await screen.getByText("Guardar").tap();

		await screen.getByText("Anotado: S/ 18.50 en Gustos").waitFor();
	});

	test("Escribir sin un monto avisa en ámbar", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("taxi 12 y pasaje");

		await screen.getByText("Continuar").tap();

		await screen.getByText("Falta el monto de Pasaje.").waitFor();
		await agent.assert(
			`${top.sheet} La hoja «Escribe tu gasto» sigue abierta con «taxi 12 y pasaje» en la caja. Justo debajo de la caja, el texto «Falta el monto de Pasaje.» en ámbar, no en rojo, sin aviso flotante ni ventana encima. El botón principal «Continuar» sigue abajo, atenuado.`,
			look,
		);
	});

	test("Varios gastos se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("Taxi 12.50, menú 15 y 8 de pasaje");

		await screen.getByText("Continuar").tap();

		await screen.getByText("Guardar todo").waitFor();
		await agent.assert(
			`${top.sheet} Sin título. Una cita «Taxi 12.50, menú 15 y 8 de pasaje». Tres filas con «Necesidades ⇅» debajo de cada nombre: Taxi S/ 12.50, Menú S/ 15.00 y Pasaje S/ 8.00, y una fila «Total» con S/ 35.50. Abajo, el botón principal «Guardar todo» y el botón de texto «Repetir».`,
			look,
		);
	});

	test("Un ingreso se reparte en los sobres y se guarda", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("me pagaron 500");

		await screen.getByText("Continuar").tap();

		await screen.getByText("Para este ciclo").waitFor();
		await agent.assert(
			`${top.sheet} «INGRESO», el monto S/ 500.00 y un control segmentado Para este ciclo | Extra con «Para este ciclo» elegido. Debajo, tres líneas con su punto de color: «Necesidades · 50%» +S/ 250.00, «Gustos · 30%» +S/ 150.00 y «Ahorro · 20%» +S/ 100.00, con los montos en verde. Abajo, el botón principal «Guardar» y el botón de texto «Repetir».`,
			look,
		);

		await screen.getByText("Guardar").tap();

		await screen.getByText("Ingreso guardado").waitFor();
	});

	test("Una pregunta se responde con lo que queda", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("¿cuánto me queda?");

		await screen.getByText("Continuar").tap();

		await screen.getByText("Listo").waitFor();
		await agent.assert(
			`${top.sheet} Una cita «¿cuánto me queda?». Centrados, «TE QUEDA · FALTAN N DÍAS» (o «FALTA 1 DÍA») y el monto S/ 640.00. Dos filas con su punto de color: Necesidades S/ 400.00 y Gustos S/ 240.00, ambas con «Alcanza todo el ciclo». Abajo, el botón principal «Listo».`,
			look,
		);
	});

	test("Una regla se guarda y se quita en Ajustes", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("Tambo siempre en gustos");

		await screen.getByText("Continuar").tap();

		await screen.getByText("¿Tambo siempre en Gustos?").waitFor();
		await screen.getByText("Guardar regla").tap();
		await expect(screen.getByText("Guardar regla")).toHaveCount(0);
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Reglas").tap();

		await screen.getByRole("button", "Quitar la regla Tambo").waitFor();
		await agent.assert(
			`${top.back} El título «Reglas» y «Cuando lo digas o escribas, lo anotamos así.». Una fila «Tambo» con el punto de color de «Gustos» y una X a la derecha. Debajo, un texto que explica cómo crear otra y «En Gratis guardas hasta 2 reglas.». No hay pestañas.`,
			look,
		);

		await screen.getByRole("button", "Quitar la regla Tambo").tap();

		await screen.getByText("Quitaste la regla de Tambo").waitFor();
	});
});
