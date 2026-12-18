import { test } from "@e2e-dev/mobile";
import { look, signIn, top } from "./support";

// Pantallas «Registrar por voz» del diseño. The voice is simulated with the prototype's five
// phrases, one per «Hablar», in this order: one expense, several, income, a question, not understood.
// With the real recognizer these need a phrase played into the emulator's microphone.
test.describe("Registrar por voz", { tags: ["registrar"] }, () => {
	// The device keeps its network between tests: «Guardado sin conexión» cuts it. Airplane mode, because
	// turning off the Wi-Fi alone leaves the emulator on mobile data.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	test("Escuchando se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByRole("button", "Terminar").waitFor();
		await agent.assert(
			`${top.sheet} Una hoja alta. Centrado, «ESCUCHANDO…» en mayúsculas pequeñas, una onda de barras verticales y las palabras que se van oyendo en letra grande con serifa, con el monto resaltado en color melocotón. Abajo, un botón redondo oscuro para terminar y el texto «Toca para terminar o haz una pausa».`,
			look,
		);
	});

	test("Entendiendo se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByRole("button", "Terminar").tap();

		await agent.assert(
			`${top.sheet} Una hoja alta. Centrado, «ENTENDIENDO…», tres puntos que laten y la frase en letra grande con serifa, con el monto resaltado en melocotón. No hay botón para terminar ni texto de ayuda.`,
			look,
		);
	});

	test("Anotado se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Deshacer").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} Una hoja alta con un círculo verde con check y «ANOTADO» en verde. El monto editable «S/ 35.00» grande y el concepto editable «Almuerzo con amigos». Un control segmentado Necesidades | Gustos | Ahorro, cada uno con su punto de color, con Gustos elegido y sin textos encimados. Abajo, el botón principal «Listo» y el botón de texto «Deshacer».`,
			look,
		);
	});

	test("Varios gastos se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Listo").tap();

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Guardar todo").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} Sin título. Una cita «Taxi 12.50, menú 15 y 8 de pasaje». Tres filas con «Necesidades ⇅» debajo de cada nombre: Taxi S/ 12.50, Menú S/ 15.00 y Pasaje S/ 8.00, y una fila «Total» con S/ 35.50. Abajo, el botón principal «Guardar todo» y el botón de texto «Repetir».`,
			look,
		);
	});

	test("Ingreso se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Listo").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Guardar todo").tap();

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Para este ciclo").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} «INGRESO», el monto «S/ 2,500.00» y el concepto «Sueldo». Un control de dos opciones «Para este ciclo» (elegida) y «Extra». Tres filas en verde: «Necesidades · 50%» +S/ 1,250.00, «Gustos · 30%» +S/ 750.00 y «Ahorro · 20%» +S/ 500.00. Abajo, el botón principal «Guardar» y el botón de texto «Repetir».`,
			look,
		);
	});

	test("No se entendió se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Listo").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Guardar todo").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Guardar").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Listo").tap();

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Intentar de nuevo").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} Un icono de micrófono tachado, el título centrado «No te escuché bien» y el texto «Habla cerca del teléfono o escríbelo.». Nada en rojo. Abajo, el botón principal «Intentar de nuevo» y el botón de texto «Escribir».`,
			look,
		);
	});

	test("Guardado sin conexión se ve como el diseño", async ({ app, device, agent, screen }) => {
		await device.setAirplaneMode(true);
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Guardado en tu teléfono").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} Centrada, una pastilla ámbar con wifi tachado y «Sin conexión». El título «Guardado en tu teléfono», la cita «Treinta y cinco soles en almuerzo con amigos» y el texto «Se sincroniza solo cuando vuelva la conexión.». Abajo, el botón principal «Listo».`,
			look,
		);
	});
});
