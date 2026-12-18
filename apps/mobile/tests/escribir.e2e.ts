import { test } from "@e2e-dev/mobile";
import { look, signIn, top } from "./support";

// Pantallas «Escribir y Plus» del diseño: Escribir, Regla, Pregunta por voz, Quipu Plus y Avisos.
test.describe("Escribir y Plus", { tags: ["escribir"] }, () => {
	const tambo = "18.50 tambo gustos";

	test("Escribir vacío se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();

		await screen.getByText("Escribe tu gasto").waitFor();
		await agent.assert(
			`${top.sheet} El título «Escribe tu gasto» y una caja de texto de una línea con «Ej.: 18.50 tambo gustos» de ejemplo. Debajo, «Monto, qué fue y, si quieres, el sobre. Prueba:» y los chips «18.50 tambo gustos», «taxi 12» y «café 9.50». El botón principal «Guardar» se ve atenuado pero no desactivado.`,
			look,
		);
	});

	test("Escribir lee el gasto en vivo como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();

		await screen.getByRole("textbox").fill(tambo);

		await agent.assert(
			`${top.sheet} La caja con «${tambo}». Debajo, «GASTO», el monto S/ 18.50, el concepto «Tambo» y un control segmentado Necesidades | Gustos | Ahorro con Gustos elegido, sin textos encimados. El botón principal «Guardar» activo.`,
			look,
		);
	});

	test("Escribir sin un monto avisa en ámbar", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();
		await screen.getByRole("textbox").fill("taxi 12 y pasaje");

		await screen.getByText("Guardar").tap();

		await screen.getByText("Falta el monto de Pasaje.").waitFor();
		await agent.assert(
			`${top.sheet} La hoja «Escribe tu gasto» sigue abierta con «taxi 12 y pasaje» en la caja. Justo debajo de la caja, el texto «Falta el monto de Pasaje.» en ámbar, no en rojo, sin aviso flotante ni ventana encima. El botón principal «Guardar» sigue abajo.`,
			look,
		);
	});

	test("Regla se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Escribir un gasto").tap();
		await screen.getByRole("textbox").fill(tambo);

		await screen.getByText("Guardar").tap();

		await screen.getByText("¿Tambo siempre en Gustos?").waitFor();
		await agent.assert(
			`${top.sheet} Una hoja baja, no alta. Los chips «Tambo» › «● Gustos», el título centrado «¿Tambo siempre en Gustos?» y el texto «La próxima vez lo anotamos así, sin preguntar.». Abajo, el botón principal «Siempre» y el botón de texto «Solo esta vez».`,
			look,
		);
	});

	test("Pregunta por voz se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Listo").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Guardar todo").tap();
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByText("Guardar").tap();

		await screen.getByRole("button", "Hablar").tap();

		await screen.getByText("Listo").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} La cita «¿Cuánto gasté en taxi este mes?», un monto centrado grande «S/ 86.50», el texto «7 viajes · S/ 12.36 en promedio» y un gráfico de cuatro barras S1, S2, S3 y S4, con S4 resaltada. Abajo, el botón principal «Listo».`,
			look,
		);
	});

	test("Quipu Plus se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Quipu Plus").tap();

		await screen.getByText("Restaurar compra").waitFor();
		await agent.assert(
			"Arriba a la izquierda hay solo un botón Cerrar con una X, y nada más arriba. Una ilustración pequeña de cuerdas, el título centrado «Quipu Plus» y «Más control, el mismo esfuerzo.». Tres beneficios con icono: «Pregúntale a tu plata con tu voz», «Avisos antes de quedarte corto» y «Reglas propias por comercio». Dos planes: «Anual» con una pastilla verde «Ahorra 42%», «S/ 7.49 al mes» y «S/ 89.90 al año», elegido; y «Mensual» «S/ 12.90 al mes». El botón principal (dice «Mantener mi plan» porque la cuenta ya tiene Plus), la letra pequeña «Renovación automática. Cancela cuando quieras.» y el botón de texto gris «Restaurar compra». No hay pestañas.",
			look,
		);
	});

	test("Avisos se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Avisos").tap();

		await screen.getByText("Resumen semanal").waitFor();
		await agent.assert(
			`${top.back} El título «Avisos» con una pastilla «Plus» al lado y el texto «Solo cuando importa. Nada de recordatorios diarios.». Un grupo de cuatro filas con interruptor: «Gustos llega al 80%» «Para frenar a tiempo» encendido; «Pago por vencer» «Un día antes» encendido; «Fin de ciclo» «Cómo te fue y qué pasa a Ahorro» encendido; «Resumen semanal» «Cada lunes a las 8 a. m.» apagado. No hay pestañas.`,
			look,
		);
	});
});
