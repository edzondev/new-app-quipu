import { test } from "@e2e-dev/mobile";
import { expect, type TestFixtures } from "e2e";
import { expectEnvelopes, noticeGone, startFirstDay } from "./support";

// Ahorros: el dinero pasa de Ahorro general (S/ 160.00) a las metas y vuelve, sin perderse.
test.describe("Ahorros", { tags: ["ahorros"] }, () => {
	type Screen = Pick<TestFixtures, "screen">;
	const cusco = "Viaje a Cusco";

	async function addGoal({ screen }: Screen, name: string) {
		await screen.getByText("Nueva meta").tap();
		await screen.getByRole("textbox", "¿Para qué?").fill(name);
		await screen.getByRole("textbox", "¿Cuánto necesitas?").fill("1200");
		await screen.getByText("Crear meta").tap();
		await noticeGone({ screen }, `Meta creada: ${name}`);
	}

	/** Two goals, and S/ 50 of Ahorro general in the second one, with its sheet open. */
	async function fundCusco({ screen }: Screen) {
		await addGoal({ screen }, "Laptop");
		await addGoal({ screen }, cusco);
		await screen.getByRole("button", cusco).tap();
		await screen.getByText("+ S/ 50").tap();
		await screen.getByText("4% · te faltan S/ 1,150.00").waitFor();
	}

	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();
		await screen.getByText("Nueva meta").waitFor();
	});

	test("Crear una meta desde Inicio quita la sugerencia", async ({ screen }) => {
		await screen.getByRole("tab", "Inicio").tap();
		await screen.getByRole("button", "Viaje").tap();
		await screen.getByRole("textbox", "¿Cuánto necesitas?").fill("1200");

		await screen.getByText("Crear meta").tap();

		await noticeGone({ screen }, "Meta creada: Viaje");
		await expect(screen.getByText("¿Para qué quieres ahorrar?")).toHaveCount(0);
		await screen.getByRole("tab", "Ahorros").tap();
		await expect(screen.getByRole("button", "Viaje")).toBeVisible();
	});

	test("Una meta sin monto o sobre el máximo no se crea", async ({ screen }) => {
		await screen.getByText("Nueva meta").tap();
		await screen.getByRole("textbox", "¿Para qué?").fill(cusco);
		await expect(screen.getByRole("button", "Crear meta")).toBeDisabled();
		const target = screen.getByRole("textbox", "¿Cuánto necesitas?");
		await target.fill("2000000");
		await screen.getByText("Crear meta").tap();
		await screen.getByText(/^El monto máximo es/).waitFor();

		await target.fill("1200");
		await screen.getByText("Crear meta").tap();

		await noticeGone({ screen }, `Meta creada: ${cusco}`);
		// One: the refused try left nothing.
		await expect(screen.getByRole("button", cusco)).toHaveCount(1);
	});

	test("Aportar saca de Ahorro general y no deja aportar de más", async ({ screen }) => {
		await addGoal({ screen }, cusco);
		await screen.getByRole("button", cusco).tap();

		await screen.getByText("+ S/ 100").tap();
		await screen.getByText("8% · te faltan S/ 1,100.00").waitFor();

		// S/ 60 are left in Ahorro general.
		await expect(screen.getByRole("button", "+ S/ 100")).toBeDisabled();
		await expect(screen.getByRole("button", "+ S/ 50")).toBeEnabled();
		await screen.getByText("Listo").tap();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "240.00", savings: "60.00" });
		await expect(screen.getByText("Apartado · S/ 100.00 en metas")).toBeVisible();
	});

	test("Eliminar una meta devuelve su dinero a Ahorro general", async ({ screen }) => {
		await fundCusco({ screen });
		await screen.getByText("Eliminar meta").tap();
		await screen.getByText(`¿Eliminar ${cusco}?`).waitFor();

		await screen.getByText("Eliminar meta").tap();

		await noticeGone({ screen }, `${cusco} eliminada`);
		await expect(screen.getByRole("button", cusco)).toHaveCount(0);
		await expect(screen.getByRole("button", "Laptop")).toBeVisible();
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "240.00", savings: "160.00" });
	});

	test("Eliminar una meta puede pasar su dinero a Gustos", async ({ screen }) => {
		await fundCusco({ screen });
		await screen.getByText("Eliminar meta").tap();
		await screen.getByRole("radio", "Pasar a lo que puedes gastar").tap();

		await screen.getByText("Eliminar meta").tap();

		await noticeGone({ screen }, `${cusco} eliminada`);
		await expectEnvelopes({ screen }, { needs: "400.00", wants: "290.00", savings: "110.00" });
	});
});
