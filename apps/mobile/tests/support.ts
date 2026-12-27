import { expect, type TestFixtures } from "e2e";
import { watchCode } from "./otp";

// Every test makes its own account and its own movements on the Convex deployment the build talks to,
// so none depends on another. The way in is exact taps (no model) to keep each test fast; the phrases
// typed in Escribir go to the AI of that deployment, which needs its OPENAI_API_KEY. The agent only
// judges the screen under test against the design in docs/diseno-v2 (the artifact «Quipu · Diseño v2»).

type Ui = Pick<TestFixtures, "app" | "screen">;

/** The name every account gets. Its email is new each time. */
export const name = "Edzon";

/** Bienvenida: the app without the session that the test before left on the phone. */
export async function openFresh({ app }: Pick<Ui, "app">) {
	await app.clearState();
	await app.open();
}

/** Código for a new account: Bienvenida → Empezar → Crear cuenta → Continuar. Returns the code. */
export async function sendCode({ app, screen }: Ui) {
	// A new email each time, so the code limits (1 per 90 s and 6 per hour, per email) never get in the way.
	const email = `e2e-${Date.now()}@e2e.quipu.test`;
	const code = await watchCode(email);
	try {
		await openFresh({ app });
		await screen.getByText("Empezar").tap();
		await screen.getByRole("textbox", "Nombre").fill(name);
		await screen.getByRole("textbox", "Correo").fill(email);
		await screen.getByText("Continuar").tap();
		await screen.getByText("Revisa tu correo").waitFor();
		return await code.read();
	} finally {
		code.close();
	}
}

/** Antes de seguir of a new account. */
export async function enter(ui: Ui) {
	const code = await sendCode(ui);
	await ui.screen.getByRole("textbox", "Código de 6 dígitos").fill(code);
	await ui.screen.getByText("Antes de seguir").waitFor();
}

/** Configuración of a new account. */
export async function setUp(ui: Ui) {
	await enter(ui);
	await ui.screen.getByRole("checkbox").tap();
	await ui.screen.getByText("Continuar").tap();
	await ui.screen.getByText("¿Cuánto ganas y cuánto tienes hoy?").waitFor();
}

/**
 * Inicio on the first day: S/ 2,500 per cycle and S/ 800 today, typed in Configuración. The S/ 800 are
 * Necesidades S/ 400, Gustos S/ 240 and Ahorro S/ 160.
 */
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

/** The first day with two spends: Taxi S/ 12.50 in Necesidades and Cine S/ 32.00 in Gustos. */
export async function startWithSpends(ui: Ui) {
	await startFirstDay(ui);
	const { screen } = ui;
	await screen.getByRole("button", "Escribir un gasto").tap();
	await screen.getByRole("textbox").fill("taxi 12.50 y cine 32");
	await screen.getByText("Continuar").tap();
	await screen.getByText("Guardar todo").tap();
	// The notice covers part of the screen for some seconds.
	await screen.getByText("2 gastos anotados").waitFor();
	await expect(screen.getByText("2 gastos anotados")).toHaveCount(0, { timeout: 15_000 });
}

/** One spend typed in Escribir, saved from the same sheet. Its notice takes the drags that start on it. */
export async function writeSpend({ screen }: Pick<Ui, "screen">, line: string) {
	await screen.getByRole("button", "Escribir un gasto").tap();
	await screen.getByRole("textbox").fill(line);
	await screen.getByText("Continuar").tap();
	await screen.getByText("Guardar").tap();
	const notice = screen.getByText(/^Anotado: /);
	await notice.waitFor();
	await expect(notice).toHaveCount(0, { timeout: 15_000 });
}

/** The judge sees the screenshot and the tree; `lookAll` also lets it scroll a long screen. */
export const look = { vision: true };
export const lookAll = { vision: true, explore: true };

/** What the design puts at the top of each kind of screen; every visual check names it. */
export const top = {
	none: "Arriba de la pantalla no hay ningún botón: ni Atrás, ni Cerrar, ni menú, ni barra de título con acciones. La barra de estado del teléfono no cuenta.",
	back: "Arriba a la izquierda hay solo un botón Atrás con un chevrón, sin texto ni título en esa barra, y nada más arriba.",
	sheet:
		"Es una hoja que sube desde abajo sobre la pantalla anterior, que queda oscurecida. Arriba de la hoja solo hay una manija para arrastrar: no hay título de barra, ni botón Cerrar visible, ni Atrás. El «Close sheet» del árbol es el fondo oscurecido y no cuenta.",
};
