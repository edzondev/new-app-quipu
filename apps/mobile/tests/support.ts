import type { TestFixtures } from "e2e";
import { watchCode } from "./otp";

// Every open starts at Bienvenida. The way in is exact taps (no model) to keep each test fast, and
// it is the same with test data in memory and with Convex: a new account by email and code, or the
// example account by email and code. Only the code changes (see `watchCode`). The agent only judges
// the screen under test against the design in docs/diseno-v2 (the artifact «Quipu · Diseño v2»).

type Ui = Pick<TestFixtures, "app" | "screen">;

/**
 * The example account of the design. Against Convex it must exist on the deployment the build
 * talks to, with the design's example data: E2E_ACCOUNT_EMAIL names it there.
 */
export const account = {
	name: "Edzon",
	email: process.env.E2E_ACCOUNT_EMAIL ?? "edzon@correo.pe",
};

/** Código for a new account: Bienvenida → Empezar → Crear cuenta → Continuar. Returns the code. */
export async function sendCode({ app, screen }: Ui) {
	// A new email each time, so the code limits (1 per 90 s and 6 per hour, per email) never get in the way.
	const email = `e2e-${Date.now()}@e2e.quipu.test`;
	const code = await watchCode(email);
	try {
		await app.open();
		await screen.getByText("Empezar").tap();
		await screen.getByRole("textbox", "Nombre").fill(account.name);
		await screen.getByRole("textbox", "Correo").fill(email);
		await screen.getByRole("checkbox").tap();
		await screen.getByText("Continuar").tap();
		await screen.getByText("Revisa tu correo").waitFor();
		return await code.read();
	} finally {
		code.close();
	}
}

/** Configuración of a new account: the code, then «Ahora no» to the passkey. */
export async function setUp(ui: Ui) {
	const code = await sendCode(ui);
	await ui.screen.getByRole("textbox", "Código de 6 dígitos").fill(code);
	await ui.screen.getByText("Ahora no").tap();
	await ui.screen.getByText("¿Cuánto ganas y cuánto tienes hoy?").waitFor();
}

/** Inicio on the first day: S/ 2,500 per cycle typed in Configuración, then Tu reparto → Empezar. */
export async function startFirstDay(ui: Ui) {
	await setUp(ui);
	const { screen } = ui;
	await screen.getByRole("button", "Escribir").tap();
	await screen.getByRole("textbox", "Ganas por ciclo").fill("2500");
	await screen.getByRole("textbox", "Tienes hoy").fill("800");
	await screen.getByText("Confirmar").tap();
	await screen.getByText("Empezar").tap();
	await screen.getByRole("tab", "Inicio").waitFor();
}

/** Inicio of the example account: Ya tengo cuenta → Correo → Enviarme un código → the code. */
export async function signIn({ app, screen }: Ui) {
	const code = await watchCode(account.email);
	try {
		await app.open();
		await screen.getByText("Ya tengo cuenta").tap();
		await screen.getByRole("textbox", "Correo").fill(account.email);
		await screen.getByText("Enviarme un código").tap();
		await screen.getByRole("textbox", "Código de 6 dígitos").fill(await code.read());
	} finally {
		code.close();
	}
	await screen.getByRole("tab", "Inicio").waitFor();
}

/** The judge sees the screenshot and the tree; `lookAll` also lets it scroll a long screen. */
export const look = { vision: true };
export const lookAll = { vision: true, explore: true };

/** What the design puts at the top of each kind of screen; every visual check names it. */
export const top = {
	none: "Arriba de la pantalla no hay ningún botón: ni Atrás, ni Cerrar, ni menú, ni barra de título con acciones.",
	back: "Arriba a la izquierda hay solo un botón Atrás con un chevrón, sin texto ni título en esa barra, y nada más arriba.",
	sheet:
		"Es una hoja que sube desde abajo sobre la pantalla anterior, que queda oscurecida. Arriba de la hoja solo hay una manija para arrastrar: no hay título de barra, ni botón Cerrar, ni Atrás.",
};
