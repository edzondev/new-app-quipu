import { randomUUID } from "node:crypto";
import type { Browser } from "@e2e-dev/web";
import { formatCents, getLimaDate } from "@quipu/backend/shared/format";
import type { App, Screen } from "e2e";
import { watchCode } from "../../mobile/tests/otp";

type Fixtures = { app: App; browser: Browser; screen: Screen };

/** The pages are server-rendered: what is typed or clicked before React takes over is lost. */
export async function hydrated(browser: Browser) {
	await browser.evaluate(
		() =>
			new Promise<null>((resolve) => {
				const check = () => {
					// The first header and main are the page's: the dev tools bring their own, without React.
					const controls = ["header", "main"].flatMap((area) => [
						...(document.querySelector(area)?.querySelectorAll("a, button, input") ?? []),
					]);
					const ready = controls.every((control) =>
						Object.keys(control).some((key) => key.startsWith("__reactProps")),
					);
					if (controls.length > 0 && ready) resolve(null);
					else setTimeout(check, 50);
				};
				check();
			}),
	);
}

export async function open({ app, browser }: Pick<Fixtures, "app" | "browser">, path: string) {
	await app.open(path);
	await hydrated(browser);
}

/** Asks for a code with a mail nobody used: each test owns its account. */
export async function sendCode({ app, browser, screen }: Fixtures, path = "/sign-in") {
	const email = `e2e-${randomUUID()}@e2e.quipu.test`;
	const code = await watchCode(email);
	try {
		await open({ app, browser }, path);
		await screen.getByLabel("Correo").fill(email);
		await screen.getByRole("button", "Enviar código").tap();
		await screen.getByRole("heading", "Revisa tu correo").waitFor();
		return { email, code: await code.read() };
	} finally {
		code.close();
	}
}

export async function enterCode(screen: Screen, code: string) {
	await screen.getByLabel("Código de 6 dígitos").fill(code);
	await screen.getByRole("button", "Entrar").tap();
}

/** Leaves a new account in «Antes de seguir». */
export async function enter(fixtures: Fixtures, path?: string) {
	const { code } = await sendCode(fixtures, path);
	await enterCode(fixtures.screen, code);
	// The browser can make a passkey, so Quipu offers one first.
	await fixtures.screen.getByRole("button", "Ahora no").tap();
	await fixtures.screen.getByRole("heading", "Antes de seguir").waitFor();
	await hydrated(fixtures.browser);
}

/** Leaves a new account in the first question. */
export async function accept(fixtures: Fixtures, path?: string) {
	await enter(fixtures, path);
	await fixtures.screen.getByRole("checkbox").check();
	await fixtures.screen.getByRole("button", "Continuar").tap();
	await fixtures.screen.getByRole("heading", "¿Cuánto ganas?").waitFor();
	await hydrated(fixtures.browser);
}

/** Leaves Lucía in Inicio with S/ 800: Necesidades 400, Gustos 240 and Ahorro 160. */
export async function startFirstDay(fixtures: Fixtures) {
	const { screen } = fixtures;
	await accept(fixtures);
	await screen.getByLabel("Tu nombre").fill("Lucía");
	await screen.getByLabel("¿Cuánto ganas?").fill("2500");
	await screen.getByRole("button", "Continuar").tap();
	await screen.getByLabel("¿Cuánto tienes hoy?").fill("800");
	await screen.getByRole("button", "Empezar").tap();
	await screen.getByRole("heading", "Hola, Lucía").waitFor();
}

type Spend = { amount: string; note: string; from?: "Necesidades" | "Gustos" };

/** Opens Registrar and fills a spend, without saving it. */
export async function fillSpend(screen: Screen, { amount, note, from = "Necesidades" }: Spend) {
	await screen.getByRole("button", "+ Registrar").tap();
	const dialog = screen.getByRole("dialog", "Registrar");
	await dialog.getByLabel("Monto").fill(amount);
	await dialog.getByText(new RegExp(`^${from} · S/`)).tap();
	await dialog.getByRole("button", "Más detalles").tap();
	await dialog.getByLabel("Concepto · opcional").fill(note);
	return dialog;
}

export async function spend(screen: Screen, values: Spend) {
	const dialog = await fillSpend(screen, values);
	await dialog.getByRole("button", "Guardar gasto").tap();
	await dialog.waitFor({ state: "hidden" });
	await movement(screen, values.note).waitFor();
}

/** An Extra income: unlike the salary, it never asks which cycle it is for. */
export async function addExtra(screen: Screen, amount: string, to: string, note: string) {
	await screen.getByRole("button", "+ Registrar").tap();
	const dialog = screen.getByRole("dialog", "Registrar");
	await dialog.getByText("Ingreso").tap();
	await dialog.getByText("Extra").tap();
	await dialog.getByText(to).tap();
	await dialog.getByLabel("Monto").fill(amount);
	await dialog.getByRole("button", "Más detalles").tap();
	await dialog.getByLabel("Concepto · opcional").fill(note);
	await dialog.getByRole("button", "Guardar ingreso").tap();
	await dialog.waitFor({ state: "hidden" });
	await movement(screen, note).waitFor();
}

export const movement = (screen: Screen, note: string) =>
	screen.getByRole("listitem").filter({ hasText: note });

/** An envelope of Inicio: «Necesidades S/ 400.00 de S/ 400.00». */
export const envelope = (screen: Screen, name: string) =>
	screen.getByRole("listitem").filter({ hasText: new RegExp(`^${name}.* de S/`) });

/** The number of today: what is free over the days left of the month, minus what was spent today. */
export function todayNumber(freeCents: number, spentCents = 0) {
	const [year, month, day] = getLimaDate().split("-").map(Number);
	const daysLeft = new Date(Date.UTC(year, month, 0)).getUTCDate() - day + 1;
	return `S/ ${formatCents(Math.max(0, Math.floor(freeCents / daysLeft) - spentCents))}`;
}
