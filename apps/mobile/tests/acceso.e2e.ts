import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import {
	acceptTerms,
	enter,
	expectEnvelopes,
	name,
	newEmail,
	openFresh,
	sendCode,
	signIn,
	startWithSpends,
	typeCode,
} from "./support";

// Crear cuenta, Código, Antes de seguir y Entrar: entra quien debe y nadie más.
test.describe("Acceso", { tags: ["acceso"] }, () => {
	// The device keeps its network between tests.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	test("Crear cuenta sin nombre o con un correo inválido no sigue", async ({ app, screen }) => {
		await openFresh({ app });
		await screen.getByText("Empezar").tap();
		await screen.getByText("Continuar").tap();
		await screen.getByText("Escribe tu nombre.").waitFor();
		await screen.getByText("Escribe tu correo.").waitFor();

		await screen.getByRole("textbox", "Nombre").fill(name);
		await screen.getByRole("textbox", "Correo").fill("edzon@quipu");
		await screen.getByText("Continuar").tap();

		await expect(screen.getByText("Correo inválido.")).toBeVisible();
		await expect(screen.getByText("Escribe tu nombre.")).toHaveCount(0);
		await expect(screen.getByText("Crea tu cuenta")).toBeVisible();
	});

	test("Sin conexión no se envía el código, y al volver sí", async ({ app, device, screen }) => {
		await openFresh({ app });
		await screen.getByText("Empezar").tap();
		await screen.getByRole("textbox", "Nombre").fill(name);
		await screen.getByRole("textbox", "Correo").fill(newEmail());
		await device.setAirplaneMode(true);
		await screen.getByText("Continuar").tap();
		await screen.getByText("Algo salió mal. Inténtalo otra vez.").waitFor();

		await device.setAirplaneMode(false);

		// The phone takes some seconds to get its network back.
		await expect(async () => {
			await screen.getByText("Continuar").tap();
			await screen.getByText("Revisa tu correo").waitFor({ timeout: 5_000 });
		}).toPass({ timeout: 60_000, intervals: [3_000] });
	});

	test("Un código equivocado no entra y el correcto sí", async ({ app, screen }) => {
		const code = await sendCode({ app, screen });
		await typeCode({ screen }, code === "111111" ? "222222" : "111111");
		await screen.getByText("Código incorrecto.").waitFor();

		await typeCode({ screen }, code);

		await expect(screen.getByText("Antes de seguir")).toBeVisible({ timeout: 20_000 });
	});

	test("Tras tres códigos equivocados el correcto ya no entra", async ({ app, screen }) => {
		const code = await sendCode({ app, screen });
		const wrong = ["111111", "222222", "333333", "444444"].filter((other) => other !== code);
		for (const other of wrong.slice(0, 3)) {
			await typeCode({ screen }, other);
			await screen.getByText("Código incorrecto.").waitFor();
		}

		await typeCode({ screen }, code);

		// The second one is Better Auth's own limit, of tries per minute: it can answer first.
		await expect(
			screen.getByText(/^(Demasiados intentos\. Pide un código nuevo|Espera un momento antes de)/),
		).toBeVisible({ timeout: 20_000 });
		await expect(screen.getByText("Revisa tu correo")).toBeVisible();
	});

	test("Volver atrás y pedir el código otra vez deja usar el que ya llegó", async ({
		app,
		screen,
	}) => {
		const code = await sendCode({ app, screen });
		await screen.getByRole("button", "Atrás").tap();
		await screen.getByText("Crea tu cuenta").waitFor();
		await screen.getByText("Continuar").tap();
		await screen.getByText("Revisa tu correo").waitFor();

		await typeCode({ screen }, code);

		await expect(screen.getByText("Antes de seguir")).toBeVisible({ timeout: 20_000 });
	});

	test("Sin marcar la casilla no se sigue, y al marcarla sí", async ({ app, screen }) => {
		await enter({ app, screen });
		await screen.getByText("Continuar").tap();
		await screen.getByText("Marca la casilla para continuar.").waitFor();
		await screen.getByText("Antes de seguir").waitFor();

		await acceptTerms({ screen });

		await expect(screen.getByText("Antes de seguir")).toHaveCount(0);
	});

	test("Cerrar sesión en Antes de seguir vuelve a Bienvenida", async ({ app, screen }) => {
		await enter({ app, screen });

		await screen.getByText("Cerrar sesión").tap();

		await expect(screen.getByText("Dilo y queda anotado.")).toBeVisible({ timeout: 20_000 });
	});

	test("Entrar con un correo sin cuenta pide el nombre", async ({ app, screen }) => {
		await openFresh({ app });
		await signIn({ screen }, newEmail());
		await screen.getByText("Antes de seguir").waitFor();
		await acceptTerms({ screen });

		await screen.getByRole("button", "Escribir").tap();

		await expect(screen.getByText("Escribe tu nombre.")).toBeVisible();
		await expect(screen.getByText("Escríbelo")).toHaveCount(0);
	});

	test("Cerrar sesión y volver a entrar conserva los datos", async ({ app, screen }) => {
		const email = newEmail();
		await startWithSpends({ app, screen }, { email });
		await screen.getByRole("tab", "Ajustes").tap();
		const signOut = screen.getByText("Cerrar sesión");
		await screen.scrollUntilVisible(signOut);
		await signOut.tap();
		// «Cancelar» does not close it.
		await screen.getByText("Cancelar").tap();
		await screen.getByText("¿Cerrar sesión?").waitFor({ state: "hidden" });
		await signOut.tap();
		await screen.getByText("¿Cerrar sesión?").waitFor();
		await signOut.tap();
		await screen.getByText("Dilo y queda anotado.").waitFor();

		await signIn({ screen }, email);

		await screen.getByRole("tab", "Inicio").waitFor();
		await expectEnvelopes({ screen }, { needs: "387.50", wants: "208.00", savings: "160.00" });
	});
});
