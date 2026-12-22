import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { accept, enter, enterCode, open, sendCode, startFirstDay } from "./support";

test.describe("acceso", () => {
	test.each(["/home", "/movements", "/savings", "/settings", "/onboarding", "/aceptar"])(
		"sin sesión, %s lleva a entrar",
		async (path, { app, browser, screen }) => {
			await app.open(path);

			await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
			await expect(browser).toHaveURL(/\/sign-in/);
		},
	);

	test.each([
		{ email: "", message: "Escribe tu correo." },
		{ email: "   ", message: "Escribe tu correo." },
		{ email: "lucia@", message: "Correo inválido." },
		{ email: "lucia arroba correo.com", message: "Correo inválido." },
	])("no envía un código a «$email»", async ({ email, message }, { app, browser, screen }) => {
		await open({ app, browser }, "/sign-in");

		await screen.getByLabel("Correo").fill(email);
		await screen.getByRole("button", "Enviar código").tap();

		await expect(screen.getByText(message)).toBeVisible();
		await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
	});

	test("un código equivocado no abre la cuenta", async ({ app, browser, screen }) => {
		const { code } = await sendCode({ app, browser, screen });

		await enterCode(screen, code === "000000" ? "111111" : "000000");
		await screen.getByText("Código incorrecto.").waitFor();
		await app.open("/home");

		await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
	});

	test("después de un código equivocado, el correcto entra", async ({ app, browser, screen }) => {
		const { code } = await sendCode({ app, browser, screen });
		await enterCode(screen, code === "000000" ? "111111" : "000000");
		await screen.getByText("Código incorrecto.").waitFor();

		await enterCode(screen, code);

		await expect(screen.getByRole("button", "Ahora no")).toBeVisible();
	});

	test("un código a medias no se envía", async ({ app, browser, screen }) => {
		await sendCode({ app, browser, screen });

		await enterCode(screen, "12345");

		await expect(screen.getByText("El código tiene 6 dígitos.")).toBeVisible();
	});

	test("un código pegado con un espacio en medio entra igual", async ({ app, browser, screen }) => {
		const { code } = await sendCode({ app, browser, screen });

		await enterCode(screen, `${code.slice(0, 3)} ${code.slice(3)}`);

		await expect(screen.getByRole("button", "Ahora no")).toBeVisible();
	});

	test("cambiar el correo vuelve con lo escrito", async ({ app, browser, screen }) => {
		const { email } = await sendCode({ app, browser, screen });

		await screen.getByRole("button", "Cambiar").tap();

		await expect(screen.getByLabel("Correo")).toHaveValue(email);
	});

	test("pedir otra vez el código lleva a escribir el que ya llegó", async ({
		app,
		browser,
		screen,
	}) => {
		const { code } = await sendCode({ app, browser, screen });
		await screen.getByRole("button", "Cambiar").tap();

		await screen.getByRole("button", "Enviar código").tap();
		await screen.getByRole("heading", "Revisa tu correo").waitFor();
		await enterCode(screen, code);

		await expect(screen.getByRole("button", "Ahora no")).toBeVisible();
	});

	test("un enlace con destino externo no saca de Quipu", async ({ app, browser, screen }) => {
		await enter({ app, browser, screen }, "/sign-in?redirect=//example.com/robo");

		await expect(browser).toHaveURL(/^http:\/\/localhost:3000\/aceptar/);
	});

	test("eliminar la cuenta sin sesión pide entrar y recuerda el destino", async ({
		app,
		browser,
		screen,
	}) => {
		await open({ app, browser }, "/eliminar-cuenta");

		await screen.getByRole("link", "Iniciar sesión para eliminar mi cuenta").tap();

		await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
		await expect(browser).toHaveURL(/\/sign-in\?redirect=%2Feliminar-cuenta$/);
	});

	test("sin marcar la casilla avisa y no deja pasar", async ({ app, browser, screen }) => {
		await enter({ app, browser, screen });

		await screen.getByRole("button", "Continuar").tap();
		await screen.getByText("Marca la casilla para continuar.").waitFor();
		await app.open("/onboarding");

		await expect(screen.getByRole("heading", "Antes de seguir")).toBeVisible();
	});

	test("lo aceptado no se vuelve a preguntar", async ({ app, browser, screen }) => {
		await accept({ app, browser, screen });

		await app.open("/aceptar");

		await expect(screen.getByRole("heading", "¿Cuánto ganas?")).toBeVisible();
	});

	test("cerrar sesión sin aceptar vuelve a entrar", async ({ app, browser, screen }) => {
		await enter({ app, browser, screen });

		await screen.getByRole("button", "Cerrar sesión").tap();

		await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
	});

	test("después de salir, Inicio pide entrar otra vez", async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });

		await screen.getByRole("button", "Cuenta").tap();
		await screen.getByRole("menuitem", "Cerrar sesión").tap();
		await screen.getByRole("heading", "Entrar a Quipu").waitFor();
		await app.open("/home");

		await expect(screen.getByRole("heading", "Entrar a Quipu")).toBeVisible();
		await expect(screen.getByText("Puedes gastar hoy")).toHaveCount(0);
	});
});
