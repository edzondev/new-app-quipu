import { expect, type TestFixtures } from "e2e";
import { watchCode } from "./otp";

// Every test makes its own account and its own movements on the Convex deployment the build talks to,
// so none depends on another. The flows are exact taps and exact amounts (no model), to be fast and to
// say what broke; the phrases typed in Escribir go to the AI of that deployment, which needs its
// OPENAI_API_KEY. The agent only judges answers and, in diseno.e2e.ts, how each screen looks.

type Ui = Pick<TestFixtures, "app" | "screen">;
type Screen = Pick<Ui, "screen">;
/** `today`: what the person has today, S/ 800 unless a test says otherwise. */
type Start = { email?: string; today?: string };

/** The name every account gets. Its email is new each time. */
export const name = "Edzon";

/** A new one each time, so the code limits (1 per 90 s and 6 per hour, per email) never get in the way. */
export function newEmail() {
	return `e2e-${Date.now()}@e2e.quipu.test`;
}

/** When each email got its last code, for the tests that come back with the same account. */
const sentAt = new Map<string, number>();
const RESEND_WAIT_MS = 92_000;

/** Bienvenida: the app without the session that the test before left on the phone. */
export async function openFresh({ app }: Pick<Ui, "app">) {
	await app.clearState();
	await app.open();
}

/** The code that `ask` sends to `email`, once Código is open. */
async function codeAfter({ screen }: Screen, email: string, ask: () => Promise<void>) {
	const code = await watchCode(email);
	try {
		await ask();
		await screen.getByText("Revisa tu correo").waitFor();
		sentAt.set(email, Date.now());
		return await code.read();
	} finally {
		code.close();
	}
}

export async function typeCode({ screen }: Screen, code: string) {
	await screen.getByRole("textbox", "Código de 6 dígitos").fill(code);
}

/** Código for a new account: Bienvenida → Empezar → Crear cuenta → Continuar. Returns the code. */
export async function sendCode(ui: Ui, email = newEmail()) {
	const { screen } = ui;
	return await codeAfter(ui, email, async () => {
		await openFresh(ui);
		await screen.getByText("Empezar").tap();
		await screen.getByRole("textbox", "Nombre").fill(name);
		await screen.getByRole("textbox", "Correo").fill(email);
		await screen.getByText("Continuar").tap();
	});
}

/** Entrar, from Bienvenida, with an email that may already have an account. */
export async function signIn(ui: Screen, email: string) {
	const { screen } = ui;
	const wait = (sentAt.get(email) ?? 0) + RESEND_WAIT_MS - Date.now();
	if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
	const code = await codeAfter(ui, email, async () => {
		await screen.getByText("Ya tengo cuenta").tap();
		await screen.getByRole("textbox", "Correo").fill(email);
		await screen.getByText("Enviarme un código").tap();
	});
	await typeCode(ui, code);
}

/** Antes de seguir of a new account. */
export async function enter(ui: Ui, email?: string) {
	await typeCode(ui, await sendCode(ui, email));
	await ui.screen.getByText("Antes de seguir").waitFor();
}

/** Accepts Antes de seguir, up to Configuración. */
export async function acceptTerms({ screen }: Screen) {
	await screen.getByRole("checkbox").tap();
	await screen.getByText("Continuar").tap();
	await screen.getByText("¿Cuánto ganas y cuánto tienes hoy?").waitFor();
}

/** Configuración of a new account. */
export async function setUp(ui: Ui, email?: string) {
	await enter(ui, email);
	await acceptTerms(ui);
}

/** What you earn and what you have today, typed in Configuración, up to «Confirmar». */
export async function typeAmounts({ screen }: Screen, income: string, today: string) {
	await screen.getByRole("button", "Escribir").tap();
	await screen.getByRole("textbox", "Ganas por ciclo").fill(income);
	await screen.getByRole("textbox", "Tienes hoy").fill(today);
	await screen.getByText("Confirmar").tap();
}

/**
 * Inicio on the first day: S/ 2,500 per cycle and S/ 800 today, typed in Configuración. The S/ 800 are
 * Necesidades S/ 400, Gustos S/ 240 and Ahorro S/ 160.
 */
export async function startFirstDay(ui: Ui, { email, today = "800" }: Start = {}) {
	await setUp(ui, email);
	await typeAmounts(ui, "2500", today);
	await ui.screen.getByText("Empezar").tap();
	await ui.screen.getByRole("tab", "Inicio").waitFor();
}

/** The first day with two spends: Taxi S/ 12.50 in Necesidades and Cine S/ 32.00 in Gustos. */
export async function startWithSpends(ui: Ui, start?: Start) {
	await startFirstDay(ui, start);
	await typeLine(ui, "taxi 12.50 y cine 32");
	await ui.screen.getByText("Guardar todo").tap();
	await noticeGone(ui, "2 gastos anotados");
}

/** A line in Escribir, up to «Continuar»: the AI reads it. */
export async function typeLine({ screen }: Screen, line: string) {
	await screen.getByRole("button", "Escribir un gasto").tap();
	await screen.getByRole("textbox").fill(line);
	await screen.getByText("Continuar").tap();
}

/** One spend typed in Escribir and saved from the same sheet. `notice`: what it says once saved. */
export async function writeSpend(ui: Screen, line: string, notice: string) {
	await typeLine(ui, line);
	await ui.screen.getByText("Guardar").tap();
	await noticeGone(ui, notice);
}

/** The notice of what was done shows, and leaves on its own: it covers part of the screen meanwhile. */
export async function noticeGone({ screen }: Screen, text: string) {
	const notice = screen.getByText(text);
	await notice.waitFor();
	await expect(notice).toHaveCount(0, { timeout: 15_000 });
}

/** Inicio shows these balances, in soles: «387.50». */
export async function expectEnvelopes(
	{ screen }: Screen,
	{ needs, wants, savings }: { needs: string; wants: string; savings: string },
) {
	await screen.getByRole("tab", "Inicio").tap();
	await screen.scrollTo("top");
	await expect(screen.getByText(`S/ ${needs}`)).toBeVisible();
	await expect(screen.getByText(`S/ ${wants}`)).toBeVisible();
	// Ahorro can be under the dock.
	await screen.scrollUntilVisible(screen.getByText(`S/ ${savings}`));
}

/** The judge sees the screenshot and the tree; `lookAll` also lets it scroll a long screen. */
export const look = { vision: true };
export const lookAll = { vision: true, explore: true };
