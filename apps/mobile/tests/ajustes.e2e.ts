import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { look, name, startFirstDay, top } from "./support";

// Pantallas «Ajustes» del diseño: Ajustes, Sobres, Ciclo de cobro, Quipu Plus y Eliminar cuenta.
test.describe("Ajustes", { tags: ["ajustes"] }, () => {
	test.beforeEach(async ({ app, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Ciclo de cobro").waitFor();
	});

	test("Ajustes se ve como el diseño", async ({ agent, screen }) => {
		await agent.assert(
			`${top.none} Arriba solo el título «Ajustes». Un avatar grande con «E», «${name}» y su correo. Grupos con icono en cada fila: «TU DINERO» con «Ciclo de cobro» «Día 1 ›», «Sobres» «50 · 30 · 20 ›» y «Reglas» «0 ›»; «AUTOMÁTICO» con «Avisos del banco» y una pastilla «Plus»; «CUENTA» con «Quipu Plus ›», «Huella o rostro» con interruptor apagado y «Exportar mis datos» «CSV». Si el teléfono no tiene bloqueo de pantalla, «Huella o rostro» sale atenuado y debajo del grupo dice «Para usar tu huella o rostro, configura uno o un bloqueo de pantalla en tu teléfono.». No hay fila «Tema oscuro». Abajo, las pestañas con Ajustes activa y sin el botón «Hablar».`,
			look,
		);

		await screen.scrollTo("bottom");
		await agent.assert(
			`El final de Ajustes: un grupo con «Cerrar sesión» y «Eliminar cuenta» en ámbar, no en rojo. Los enlaces «Términos · Privacidad · Libro de Reclamaciones».`,
			look,
		);
	});

	test("Sobres se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByText("Sobres").tap();

		await screen.getByText("Guardar").waitFor();
		await agent.assert(
			`${top.back} El título «Sobres» y «Cómo se reparte cada sueldo de S/ 2,500.00.». Una barra dividida en tres colores. Un deslizador «● Necesidades 50%» con «S/ 1,250.00 por ciclo», otro «● Gustos 30%» con «S/ 750.00 por ciclo», y «● Ahorro 20%» con «Lo que queda: S/ 500.00 por ciclo» sin deslizador. Abajo, pegado al borde inferior, el botón principal «Guardar». No hay pestañas.`,
			look,
		);
	});

	test("Cambiar los sobres queda en Ajustes", async ({ agent, screen }) => {
		await screen.getByText("Sobres").tap();
		const slider = await screen.getByRole("slider", "Necesidades, porcentaje").boundingBox();
		if (!slider) throw new Error("The slider is not on the screen");
		// The bar goes from 0 to 95.
		await screen.tapAt({
			x: slider.x + (slider.width * 60) / 95,
			y: slider.y + slider.height / 2,
		});

		await screen.getByText("Guardar").tap();

		await screen.getByText("Sobres actualizados").waitFor();
		await agent.assert("En Ajustes, la fila «Sobres» dice «60 · 30 · 10 ›».", look);
	});

	test("Ciclo de cobro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByText("Ciclo de cobro").tap();

		await screen.getByText("¿Qué día cobras?").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Qué día cobras?», «Tu ciclo empieza ese día cada mes.» y una cuadrícula con los días del 1 al 31, todos del mismo tamaño y alineados, con el 1 elegido. Abajo, el botón principal «Guardar».`,
			look,
		);
	});

	test("Cambiar el día de cobro queda en Ajustes", async ({ agent, screen }) => {
		await screen.getByText("Ciclo de cobro").tap();
		await screen.getByRole("radio", "Día 30").tap();

		await screen.getByText("Guardar").tap();

		await screen.getByText("Cobras el día 30").waitFor();
		await agent.assert(
			`${top.none} Ajustes sin ninguna hoja encima. La fila «Ciclo de cobro» dice «Día 30 ›». Sobre las pestañas flota el aviso «Cobras el día 30» con una X para cerrarlo, sin botón «Deshacer».`,
			look,
		);
	});

	// The emulator has no Google Play account, so the plans may not load: only the rest is checked.
	test("Quipu Plus se ve como el diseño y se cierra", async ({ agent, screen }) => {
		await screen.getByText("Quipu Plus").tap();

		await screen.getByText("Restaurar compra").waitFor();
		await agent.assert(
			"Arriba a la izquierda hay solo un botón Cerrar con una X. Una ilustración pequeña de cuerdas con nudos, el título centrado «Quipu Plus», entero, sin letras cortadas, y «Más control, el mismo esfuerzo.». Tres filas con icono: «Pregúntale a tu plata sin límite», «Todas las reglas por comercio que quieras» y «Anota los avisos de tu banco». Abajo, el botón principal «Continuar» y el botón de texto «Restaurar compra». Entre las filas y el botón puede haber planes con su precio, un indicador de carga o el aviso ámbar «No pudimos cargar los planes. Inténtalo otra vez.»: cualquiera de los tres es correcto. Nada en rojo.",
			look,
		);

		await screen.getByRole("button", "Cerrar").tap();

		await screen.getByText("Ciclo de cobro").waitFor();
	});

	test("Cerrar sesión pregunta antes y Cancelar vuelve a Ajustes", async ({ agent, screen }) => {
		await screen.scrollUntilVisible(screen.getByText("Cerrar sesión"));
		await screen.getByText("Cerrar sesión").tap();

		await screen.getByText("¿Cerrar sesión?").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Cerrar sesión?» y «Tus movimientos quedan guardados. Vuelve a entrar cuando quieras.». Abajo, el botón principal «Cerrar sesión», que no es ámbar ni rojo, y el botón de texto «Cancelar».`,
			look,
		);

		await screen.getByText("Cancelar").tap();

		await expect(screen.getByText("¿Cerrar sesión?")).toHaveCount(0);
		await expect(screen.getByText("Eliminar cuenta")).toBeVisible();
	});

	test("Confirmar Cerrar sesión vuelve a Bienvenida", async ({ screen }) => {
		await screen.scrollUntilVisible(screen.getByText("Cerrar sesión"));
		await screen.getByText("Cerrar sesión").tap();
		await screen.getByText("¿Cerrar sesión?").waitFor();

		await screen.getByText("Cerrar sesión").tap();

		await expect(screen.getByText("Dilo y queda anotado.")).toBeVisible();
	});

	test("Eliminar cuenta se ve como el diseño", async ({ agent, screen }) => {
		await screen.scrollUntilVisible(screen.getByText("Eliminar cuenta"));
		await screen.getByText("Eliminar cuenta").tap();

		await screen.getByText("Mantén presionado 2 segundos").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Eliminar tu cuenta?» y «Se borran tus movimientos, sobres y metas. No se puede deshacer.». Abajo, un botón «Mantén para eliminar» en ámbar, no en rojo, el texto «Mantén presionado 2 segundos» y el botón de texto «Cancelar».`,
			look,
		);
	});
});
