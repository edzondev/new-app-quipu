import { test } from "@e2e-dev/mobile";
import { expectEnvelopes, noticeGone, startFirstDay } from "./support";

// Hablar sin que nadie hable. Un gasto, varios o un ingreso dichos need a phrase played into the
// emulator's microphone.
test.describe("Registrar por voz", { tags: ["registrar"] }, () => {
	test("Si no te escucha, puedes reintentar o escribirlo", async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		// Nobody speaks: it gives up on its own after 8 s.
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("No te escuché bien").waitFor({ timeout: 20_000 });
		await screen.getByText("Intentar de nuevo").tap();
		await screen.getByRole("button", "Terminar").waitFor();
		await screen.getByText("No te escuché bien").waitFor({ timeout: 20_000 });

		await screen.getByText("Escribir").tap();
		await screen.getByRole("textbox").fill("taxi 12.50");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Guardar").tap();

		await noticeGone({ screen }, "Anotado: S/ 12.50 en Necesidades");
		await expectEnvelopes({ screen }, { needs: "387.50", wants: "240.00", savings: "160.00" });
	});
});
