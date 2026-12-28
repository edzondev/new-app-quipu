import { test } from "@e2e-dev/mobile";
import { expect, type TestFixtures } from "e2e";
import { expectEnvelopes, startFirstDay, typeLine, writeSpend } from "./support";

// Reglas: se crean escribiéndolas, se aplican al siguiente gasto y se quitan en Ajustes.
test.describe("Reglas", { tags: ["reglas"] }, () => {
	type Screen = Pick<TestFixtures, "screen">;

	async function saveRule({ screen }: Screen, line: string) {
		await typeLine({ screen }, line);
		await screen.getByText("Guardar regla").tap();
	}

	async function openRules({ screen }: Screen) {
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Reglas").tap();
	}

	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
	});

	test("Una regla decide el sobre del siguiente gasto", async ({ screen }) => {
		// Without the rule, the AI puts Tambo in Gustos.
		await saveRule({ screen }, "Tambo siempre en necesidades");
		await screen.getByText("Guardar regla").waitFor({ state: "hidden" });

		await writeSpend({ screen }, "tambo 9", "Anotado: S/ 9.00 en Necesidades");

		await expectEnvelopes({ screen }, { needs: "391.00", wants: "240.00", savings: "160.00" });
	});

	test("Quitar una regla se puede deshacer", async ({ screen }) => {
		await saveRule({ screen }, "Tambo siempre en gustos");
		await screen.getByText("Guardar regla").waitFor({ state: "hidden" });
		await openRules({ screen });
		const remove = screen.getByRole("button", "Quitar la regla Tambo");
		await remove.tap();
		await screen.getByText(/^Aún no tienes reglas/).waitFor();

		await screen.getByText("Deshacer").tap();

		await expect(remove).toBeVisible({ timeout: 20_000 });
	});

	test("La tercera regla no se guarda y ofrece Quipu Plus", async ({ screen }) => {
		for (const line of ["Tambo siempre en gustos", "Starbucks siempre en gustos"]) {
			await saveRule({ screen }, line);
			await screen.getByText("Guardar regla").waitFor({ state: "hidden" });
		}
		await saveRule({ screen }, "Rappi siempre en gustos");
		await screen.getByText("Ya tienes 2 reglas").waitFor();

		await screen.getByText("Ahora no").tap();

		await openRules({ screen });
		await expect(screen.getByRole("button", "Quitar la regla Tambo")).toBeVisible();
		await expect(screen.getByRole("button", "Quitar la regla Starbucks")).toBeVisible();
		await expect(screen.getByRole("button", "Quitar la regla Rappi")).toHaveCount(0);
	});
});
