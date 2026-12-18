import { test } from "@e2e-dev/mobile";
import { look, startFirstDay, top } from "./support";

// Pantallas «Registrar por voz» del diseño que salen sin hablar. Entendiendo, un gasto, varios e
// ingreso need a phrase played into the emulator's microphone.
test.describe("Registrar por voz", { tags: ["registrar"] }, () => {
	// The device keeps its network between tests: «Sin conexión» cuts it. Airplane mode, because
	// turning off the Wi-Fi alone leaves the emulator on mobile data.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	test("Escuchando se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByRole("button", "Terminar").waitFor();
		await agent.assert(
			`${top.sheet} Una hoja alta. Centrado, «ESCUCHANDO…» en mayúsculas pequeñas y una onda de barras verticales. Abajo, un botón redondo oscuro para terminar y el texto «Toca para terminar o haz una pausa».`,
			look,
		);
	});

	test("No se entendió se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });

		// Nobody speaks: it gives up on its own after 8 s.
		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Intentar de nuevo").waitFor({ timeout: 20_000 });
		await agent.assert(
			`${top.sheet} Un icono de micrófono tachado, el título centrado «No te escuché bien» y el texto «Habla cerca del teléfono o escríbelo.». Nada en rojo. Abajo, el botón principal «Intentar de nuevo» y el botón de texto «Escribir».`,
			look,
		);
	});

	test("Sin conexión no anota y lo dice", async ({ app, device, agent, screen }) => {
		await startFirstDay({ app, screen });
		await device.setAirplaneMode(true);
		await screen.getByText("Sin conexión").waitFor();

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Inténtalo cuando vuelva.").waitFor();
		await agent.assert(
			`${top.sheet} Centrada, una pastilla ámbar con wifi tachado y «Sin conexión», y el texto «Inténtalo cuando vuelva.». Abajo, el botón principal «Listo». Nada dice que se guardó algo.`,
			look,
		);
	});
});
