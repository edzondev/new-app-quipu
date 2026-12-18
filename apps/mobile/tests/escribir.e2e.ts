import { test } from "@e2e-dev/mobile";
import { look, startFirstDay, top } from "./support";

// Pantallas «Escribir» del diseño, y Varios gastos, que también sale de una línea escrita.
test.describe("Escribir", { tags: ["escribir"] }, () => {
	const tambo = "18.50 tambo gustos";

	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();
		await screen.getByText("Escribe tu gasto").waitFor();
	});

	test("Escribir vacío se ve como el diseño", async ({ agent }) => {
		await agent.assert(
			`${top.sheet} El título «Escribe tu gasto» y una caja de texto de una línea con «Ej.: 18.50 tambo gustos» de ejemplo. Debajo, «Monto, qué fue y, si quieres, el sobre. Prueba:» y los chips «18.50 tambo gustos», «taxi 12» y «café 9.50». El botón principal «Guardar» se ve atenuado pero no desactivado. El teclado del teléfono está abierto y la hoja queda encima de él.`,
			look,
		);
	});

	test("Escribir lee el gasto al hacer una pausa como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill(tambo);

		await screen.getByText("Tambo", { exact: true }).waitFor();
		await agent.assert(
			`${top.sheet} La caja con «${tambo}». Debajo, «GASTO», el monto S/ 18.50, el concepto «Tambo» y un control segmentado Necesidades | Gustos | Ahorro con Gustos elegido, sin textos encimados. El botón principal «Guardar» activo.`,
			look,
		);
	});

	test("Escribir sin un monto avisa en ámbar", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("taxi 12 y pasaje");
		await screen.getByText("Entendiendo…").waitFor();
		await screen.getByText("Entendiendo…").waitFor({ state: "hidden" });

		await screen.getByText("Guardar").tap();

		await screen.getByText("Falta el monto de Pasaje.").waitFor();
		await agent.assert(
			`${top.sheet} La hoja «Escribe tu gasto» sigue abierta con «taxi 12 y pasaje» en la caja. Justo debajo de la caja, el texto «Falta el monto de Pasaje.» en ámbar, no en rojo, sin aviso flotante ni ventana encima. El botón principal «Guardar» sigue abajo.`,
			look,
		);
	});

	test("Varios gastos se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("textbox").fill("Taxi 12.50, menú 15 y 8 de pasaje");
		await screen.getByText("3 gastos").waitFor();

		await screen.getByText("Guardar").tap();

		await screen.getByText("Guardar todo").waitFor();
		await agent.assert(
			`${top.sheet} Sin título. Una cita «Taxi 12.50, menú 15 y 8 de pasaje». Tres filas con «Necesidades ⇅» debajo de cada nombre: Taxi S/ 12.50, Menú S/ 15.00 y Pasaje S/ 8.00, y una fila «Total» con S/ 35.50. Abajo, el botón principal «Guardar todo» y el botón de texto «Repetir».`,
			look,
		);
	});
});
