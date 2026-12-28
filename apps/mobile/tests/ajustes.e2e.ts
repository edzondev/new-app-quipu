import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { expectEnvelopes, newEmail, noticeGone, signIn, startFirstDay } from "./support";

// Ajustes: cada cambio queda guardado, y eliminar la cuenta borra todo.
test.describe("Ajustes", { tags: ["ajustes"] }, () => {
	test("Cambiar los sobres reparte otra vez el dinero", async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Sobres").tap();
		const slider = await screen.getByRole("slider", "Necesidades, porcentaje").boundingBox();
		if (!slider) throw new Error("The slider is not on the screen");
		// The bar goes from 0 to 95.
		await screen.tapAt({
			x: slider.x + (slider.width * 60) / 95,
			y: slider.y + slider.height / 2,
		});
		await screen.getByText("60%").waitFor();

		await screen.getByText("Guardar").tap();

		await noticeGone({ screen }, "Sobres actualizados");
		await expect(screen.getByText("60 · 30 · 10")).toBeVisible();
		await expectEnvelopes({ screen }, { needs: "480.00", wants: "240.00", savings: "80.00" });
	});

	test("Cambiar el día de cobro queda en Ajustes", async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Ciclo de cobro").tap();
		await screen.getByRole("radio", "Día 30").tap();

		await screen.getByText("Guardar").tap();

		await noticeGone({ screen }, "Cobras el día 30");
		await expect(screen.getByText("Día 30")).toBeVisible();
	});

	test("Exportar abre el menú para compartir el archivo", async ({ app, device, screen }) => {
		await startFirstDay({ app, screen });
		const { bundleId } = await device.foregroundApp();
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Exportar mis datos").tap();

		// Android's own sheet is another app.
		await expect
			.poll(async () => (await device.foregroundApp()).bundleId, { timeout: 20_000 })
			.not.toBe(bundleId);
	});

	test("Avisos del banco sin Plus lleva a Quipu Plus", async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Avisos del banco").tap();

		await expect(screen.getByText("Más control, el mismo esfuerzo.")).toBeVisible();
		await screen.getByRole("button", "Cerrar").tap();
		await expect(screen.getByText("Avisos del banco")).toBeVisible();
	});

	test("Eliminar la cuenta borra todo y se empieza de cero", async ({ app, screen }) => {
		const email = newEmail();
		await startFirstDay({ app, screen }, { email });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.scrollUntilVisible(screen.getByText("Eliminar cuenta"));
		await screen.getByText("Eliminar cuenta").tap();
		const hold = screen.getByRole(
			"button",
			"Mantén presionado dos segundos para eliminar tu cuenta",
		);
		// A tap is not enough.
		await hold.tap();
		await screen.getByText("¿Eliminar tu cuenta?").waitFor();
		await hold.longPress({ duration: 3_000 });
		await screen.getByText("Dilo y queda anotado.").waitFor();

		await signIn({ screen }, email);

		// The same email is a new account: it has to accept the terms again.
		await expect(screen.getByText("Antes de seguir")).toBeVisible({ timeout: 20_000 });
	});
});
