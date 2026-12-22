import { test } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";
import { envelope, open, startFirstDay, todayNumber } from "./support";

const goal = (screen: Screen, name: string) =>
	screen.getByRole("article").filter({ hasText: name });

async function createGoal(screen: Screen, name: string, amount: string) {
	await screen.getByRole("button", /^(\+ Nueva|Crear) meta$/).tap();
	const dialog = screen.getByRole("dialog", "Nueva meta");
	await dialog.getByLabel("Nombre de la meta").fill(name);
	await dialog.getByLabel("Meta").fill(amount);
	await dialog.getByRole("button", "Crear meta").tap();
	await dialog.waitFor({ state: "hidden" });
	await goal(screen, name).waitFor();
}

async function contribute(screen: Screen, name: string, amount: string) {
	await goal(screen, name).getByRole("button", "+ Aportar").tap();
	const dialog = screen.getByRole("dialog", `Aportar · ${name}`);
	await dialog.getByLabel("Monto").fill(amount);
	return dialog;
}

/** Leaves «Laptop» empty and an `amount` in Ahorro general that does not come from the envelope. */
async function saveWithoutGoal(screen: Screen, amount: string) {
	await createGoal(screen, "Laptop", "1000");
	await createGoal(screen, "Viaje", "200");
	const aporte = await contribute(screen, "Viaje", amount);
	await aporte.getByRole("button", "Aportar").tap();
	await aporte.waitFor({ state: "hidden" });
	await goal(screen, "Viaje").getByRole("button", "Editar meta").tap();
	await screen.getByRole("dialog", "Editar meta").getByRole("button", "Borrar meta").tap();
	await screen.getByRole("alertdialog").getByRole("button", "Borrar meta").tap();
	await goal(screen, "Viaje").waitFor({ state: "hidden" });
}

test.describe("ahorros", () => {
	test.beforeEach(async ({ app, browser, screen }) => {
		await startFirstDay({ app, browser, screen });
		await open({ app, browser }, "/savings");
		await screen.getByRole("heading", "Ahorros").waitFor();
	});

	test("una meta nueva sigue ahí al recargar", async ({ browser, screen }) => {
		await createGoal(screen, "Viaje", "1,500.50");

		await browser.reload();

		await expect(goal(screen, "Viaje")).toContainText("de S/ 1,500.50 · 0%");
	});

	test("una meta sin nombre o sin monto no se crea", async ({ browser, screen }) => {
		await screen.getByRole("button", "Crear meta").tap();
		const dialog = screen.getByRole("dialog", "Nueva meta");
		await dialog.getByRole("button", "Crear meta").tap();
		await dialog.getByText("Ponle un nombre.").waitFor();
		await dialog.getByText("Define cuánto quieres juntar.").waitFor();
		await dialog.getByLabel("Nombre de la meta").fill("   ");
		await dialog.getByLabel("Meta").fill("0");
		await dialog.getByRole("button", "Crear meta").tap();
		await dialog.getByText("Ponle un nombre.").waitFor();
		await browser.reload();

		await expect(screen.getByText("Crea tu primera meta")).toBeVisible();
	});

	test("una meta de más de un millón no se crea", async ({ browser, screen }) => {
		await screen.getByRole("button", "Crear meta").tap();
		const dialog = screen.getByRole("dialog", "Nueva meta");
		await dialog.getByLabel("Nombre de la meta").fill("Casa");
		await dialog.getByLabel("Meta").fill("1000000.01");
		await dialog.getByRole("button", "Crear meta").tap();
		await dialog.getByText("El monto máximo es S/ 1 000 000").waitFor();

		await browser.reload();

		await expect(screen.getByText("Crea tu primera meta")).toBeVisible();
	});

	test("doble clic en «Crear meta» crea una", async ({ screen }) => {
		await screen.getByRole("button", "Crear meta").tap();
		const dialog = screen.getByRole("dialog", "Nueva meta");
		await dialog.getByLabel("Nombre de la meta").fill("Viaje");
		await dialog.getByLabel("Meta").fill("500");
		await dialog.getByRole("button", "Crear meta").doubleTap();
		await dialog.waitFor({ state: "hidden" });

		await expect(goal(screen, "Viaje")).toHaveCount(1);
	});

	test("aportar sale del sobre Ahorro y no del número de hoy", async ({ app, browser, screen }) => {
		await createGoal(screen, "Laptop", "1000");
		await createGoal(screen, "Viaje", "200");
		const dialog = await contribute(screen, "Viaje", "50");
		await dialog.getByRole("button", "Aportar").tap();
		await goal(screen, "Viaje").getByText("de S/ 200.00 · 25%").waitFor();
		await goal(screen, "Laptop").getByText("de S/ 1,000.00 · 0%").waitFor();

		await open({ app, browser }, "/home");

		await expect(envelope(screen, "Ahorro")).toContainText("S/ 110.00 de S/ 160.00");
		await expect(screen.getByText(todayNumber(64_000))).toBeVisible();
	});

	test("no deja aportar más de lo que hay en Ahorro", async ({ browser, screen }) => {
		await createGoal(screen, "Viaje", "1000");
		const dialog = await contribute(screen, "Viaje", "160.01");
		await dialog.getByRole("button", "Aportar").tap();
		await dialog.getByText("Solo tienes S/ 160.00 para este ahorro. Baja el monto.").waitFor();

		await browser.reload();

		await expect(goal(screen, "Viaje")).toContainText("de S/ 1,000.00 · 0%");
	});

	test("aportar todo el Ahorro completa la meta", async ({ screen }) => {
		await createGoal(screen, "Viaje", "160");
		const dialog = await contribute(screen, "Viaje", "160");
		await dialog.getByRole("button", "Aportar").tap();

		await expect(goal(screen, "Viaje")).toContainText("de S/ 160.00 · Meta alcanzada");
		await expect(goal(screen, "Viaje").getByRole("button", "+ Aportar")).toHaveCount(0);
	});

	test("doble clic en «Aportar» aporta una vez", async ({ screen }) => {
		await createGoal(screen, "Viaje", "200");
		const dialog = await contribute(screen, "Viaje", "50");
		await dialog.getByRole("button", "Aportar").doubleTap();
		await dialog.waitFor({ state: "hidden" });

		await expect(goal(screen, "Viaje")).toContainText("de S/ 200.00 · 25%");
	});

	test("editar la segunda meta no toca la primera", async ({ screen }) => {
		await createGoal(screen, "Laptop", "1000");
		await createGoal(screen, "Viaje", "1500");
		await goal(screen, "Viaje").getByRole("button", "Editar meta").tap();
		const dialog = screen.getByRole("dialog", "Editar meta");
		await dialog.getByLabel("Nombre de la meta").fill("Cusco");
		await dialog.getByRole("button", "Guardar meta").tap();

		await expect(goal(screen, "Cusco")).toContainText("de S/ 1,500.00 · 0%");
		await expect(goal(screen, "Laptop")).toContainText("de S/ 1,000.00 · 0%");
	});

	test("borrar una meta deja su dinero en Ahorro general", async ({ screen }) => {
		await saveWithoutGoal(screen, "50");

		await expect(screen.getByText("Ahorro general · S/ 160.00")).toBeVisible();
		await expect(goal(screen, "Viaje")).toHaveCount(0);
		await expect(goal(screen, "Laptop")).toBeVisible();
	});

	test("el dinero de una meta borrada se puede pasar a otra", async ({ screen }) => {
		await saveWithoutGoal(screen, "160");
		const dialog = await contribute(screen, "Laptop", "100");
		await dialog.getByRole("button", "Aportar").tap();

		await expect(goal(screen, "Laptop")).toContainText("de S/ 1,000.00 · 10%");
		await expect(screen.getByText("Ahorro general · S/ 60.00")).toBeVisible();
	});

	test("un aporte junta el sobre de este mes y lo ahorrado antes", async ({
		app,
		browser,
		screen,
	}) => {
		await saveWithoutGoal(screen, "50");
		const dialog = await contribute(screen, "Laptop", "160");
		await dialog.getByRole("button", "Aportar").tap();
		await goal(screen, "Laptop").getByText("de S/ 1,000.00 · 16%").waitFor();
		await screen.getByText("Ahorro general · S/ 0.00").waitFor();

		await open({ app, browser }, "/home");

		await expect(envelope(screen, "Ahorro")).toContainText("S/ 0.00 de S/ 160.00");
	});

	test("aportar más que Ahorro general no mueve nada", async ({ browser, screen }) => {
		await saveWithoutGoal(screen, "50");
		const dialog = await contribute(screen, "Laptop", "160.01");
		await dialog.getByRole("button", "Aportar").tap();
		await dialog.getByText("Solo tienes S/ 160.00 para este ahorro. Baja el monto.").waitFor();

		await browser.reload();

		await expect(screen.getByText("Ahorro general · S/ 160.00")).toBeVisible();
		await expect(goal(screen, "Laptop")).toContainText("de S/ 1,000.00 · 0%");
	});

	test("eliminar un aporte devuelve el dinero al sobre Ahorro", async ({
		app,
		browser,
		screen,
	}) => {
		await createGoal(screen, "Viaje", "200");
		for (const amount of ["30", "50"]) {
			const aporte = await contribute(screen, "Viaje", amount);
			await aporte.getByRole("button", "Aportar").tap();
			await aporte.waitFor({ state: "hidden" });
		}
		await open({ app, browser }, "/movements");
		// The newest goes first: the S/ 30.00 is the second one shown.
		await screen.getByRole("listitem").filter({ hasText: "S/ 30.00" }).getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Editar ahorro");
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByText("¿Eliminar este ahorro?").waitFor();
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.waitFor({ state: "hidden" });

		await open({ app, browser }, "/home");

		await expect(envelope(screen, "Ahorro")).toContainText("S/ 110.00 de S/ 160.00");
	});

	test("un ingreso que ya se ahorró no se puede eliminar", async ({ app, browser, screen }) => {
		await createGoal(screen, "Viaje", "200");
		const aporte = await contribute(screen, "Viaje", "50");
		await aporte.getByRole("button", "Aportar").tap();
		await aporte.waitFor({ state: "hidden" });
		await open({ app, browser }, "/movements");
		await screen.getByRole("listitem").filter({ hasText: "+ S/ 800.00" }).getByRole("button").tap();
		const dialog = screen.getByRole("dialog", "Registrar");
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByRole("button", "Eliminar").tap();
		await dialog.getByText("Ya usaste parte de este ingreso en tu ahorro.").waitFor();

		await open({ app, browser }, "/home");

		await expect(envelope(screen, "Necesidades")).toContainText("S/ 400.00 de S/ 400.00");
		await expect(envelope(screen, "Ahorro")).toContainText("S/ 110.00 de S/ 160.00");
	});
});
