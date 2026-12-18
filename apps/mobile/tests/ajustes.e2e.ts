import { test } from "@e2e-dev/mobile";
import { account, look, lookAll, signIn, top } from "./support";

// Pantallas «Ajustes» del diseño: Ajustes, Sobres, Ciclo de cobro, Permiso del banco, Elegir bancos,
// Gasto del banco y Eliminar cuenta.
test.describe("Ajustes", { tags: ["ajustes"] }, () => {
	test("Ajustes se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Ciclo de cobro").waitFor();
		await agent.assert(
			`${top.none} Arriba solo el título «Ajustes». Un avatar grande con «E», «${account.name}» y «${account.email}». Grupos con icono en cada fila: «TU DINERO» con «Ciclo de cobro» «Día 30 ›» y «Sobres» «50 · 30 · 20 ›»; «AUTOMÁTICO» con «Avisos del banco» con pastilla Android y «Avisos» con pastilla Plus; «CUENTA» con «Quipu Plus» «Activo ›», «Huella o rostro» con interruptor encendido, «Tema oscuro» con interruptor apagado y «Exportar mis datos» «CSV». Otro grupo con «Cerrar sesión» y «Eliminar cuenta» en ámbar, no en rojo. Los enlaces «Términos · Privacidad · Libro de Reclamaciones». Abajo, las pestañas con Ajustes activa y sin el botón «Hablar».`,
			lookAll,
		);
	});

	test("Sobres se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Sobres").tap();

		await screen.getByText("Guardar").waitFor();
		await agent.assert(
			`${top.back} El título «Sobres» y «Cómo se reparte cada sueldo de S/ 2,500.00.». Una barra dividida en tres colores. Un deslizador «● Necesidades 50%» con «S/ 1,250.00 por ciclo», otro «● Gustos 30%» con «S/ 750.00 por ciclo», y «● Ahorro 20%» con «Lo que queda: S/ 500.00 por ciclo» sin deslizador. Debajo, «Si un sobre se va a quedar corto antes de tu cobro, Quipu te avisa.». Abajo, pegado al borde inferior, el botón principal «Guardar». No hay pestañas.`,
			look,
		);
	});

	test("Ciclo de cobro se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Ciclo de cobro").tap();

		await screen.getByText("¿Qué día cobras?").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Qué día cobras?», «Tu ciclo empieza ese día cada mes.» y una cuadrícula con los días del 1 al 31, todos del mismo tamaño y alineados, con el 30 elegido. Abajo, el botón principal «Guardar».`,
			look,
		);
	});

	test("Permiso del banco se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Avisos del banco").tap();

		await screen.getByText("Permitir").waitFor();
		await agent.assert(
			"Arriba hay solo un botón Atrás con chevrón a la izquierda y una pastilla «Solo Android» a la derecha. Una ilustración de una notificación que cae en un cordón con nudos, el título centrado «Anota sin escribir nada» y «Quipu lee solo los avisos del banco y Yape que elijas, para anotar tus gastos. Nada más.». Abajo, pegados al borde inferior, el botón principal «Permitir» y el botón de texto «Ahora no».",
			look,
		);
	});

	test("Elegir bancos se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Avisos del banco").tap();

		await screen.getByText("Permitir").tap();

		await screen.getByText("Tus bancos").waitFor();
		await agent.assert(
			`${top.back} El título «Tus bancos» y «Elige de cuáles leer avisos.». Seis filas, cada una con un cuadro de color con la inicial y una casilla a la derecha: BCP marcada, Yape marcada, Interbank, BBVA, Plin y Scotiabank sin marcar. Abajo, el botón principal «Listo».`,
			look,
		);
	});

	test("Gasto del banco se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Avisos del banco").tap();
		await screen.getByText("Permitir").tap();

		await screen.getByText("Listo").tap();

		await screen.getByText("Descartar").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} Una hoja alta. Una línea con un cuadro «Y» y «Yape · ahora mismo», el monto S/ 15.00, el concepto «Juan Pérez» y un control segmentado Necesidades | Gustos | Ahorro con Gustos elegido, sin textos encimados. Abajo, el botón principal «Guardar» y el botón de texto «Descartar».`,
			look,
		);
	});

	test("Eliminar cuenta se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.scrollUntilVisible(screen.getByText("Eliminar cuenta"));
		await screen.getByText("Eliminar cuenta").tap();

		await screen.getByText("Mantén presionado 2 segundos").waitFor();
		await agent.assert(
			`${top.sheet} El título «¿Eliminar tu cuenta?» y «Se borran tus movimientos, sobres y metas. No se puede deshacer.». Abajo, un botón «Mantén para eliminar» en ámbar, no en rojo, el texto «Mantén presionado 2 segundos» y el botón de texto «Cancelar».`,
			look,
		);
	});
});
