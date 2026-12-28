import { test } from "@e2e-dev/mobile";
import { expect, type TestFixtures } from "e2e";
import {
	acceptTerms,
	look,
	lookAll,
	name,
	noticeGone,
	openFresh,
	sendCode,
	setUp,
	startFirstDay,
	startWithSpends,
	typeCode,
	typeLine,
} from "./support";

// Cómo se ve cada pantalla, contra el diseño de docs/diseno-v2 (the artifact «Quipu · Diseño v2»). What
// each one does is in the other files. Each test walks several screens with one account.
test.describe("Diseño", { tags: ["diseno"] }, () => {
	/** What the design puts at the top of each kind of screen. */
	const top = {
		none: "Arriba de la pantalla no hay ningún botón: ni Atrás, ni Cerrar, ni menú, ni barra de título con acciones. La barra de estado del teléfono no cuenta.",
		back: "Arriba a la izquierda hay solo un botón Atrás con un chevrón, sin texto ni título en esa barra, y nada más arriba.",
		sheet:
			"Es una hoja que sube desde abajo sobre la pantalla anterior, que queda oscurecida. Arriba de la hoja solo hay una manija para arrastrar: no hay título de barra, ni botón Cerrar visible, ni Atrás. El «Close sheet» del árbol es el fondo oscurecido y no cuenta.",
	};
	const amber = "en ámbar (naranja oscuro), nunca en rojo, y sin ningún aviso flotante ni diálogo";
	const dock =
		"el botón redondeado «Hablar» con micrófono y a su lado un botón redondo de teclado y, debajo, las pestañas Inicio, Movimientos, Ahorros y Ajustes con icono";

	/** A difference is kept for the end of the test, so one run shows those of every screen. */
	async function compare(
		{ agent }: Pick<TestFixtures, "agent">,
		design: string,
		options: typeof look | typeof lookAll = look,
	) {
		const difference = await agent.assert(design, options).then(() => "", String);
		expect.soft(difference).toBe("");
	}

	// The device keeps its theme between tests.
	test.afterEach(async ({ device }) => {
		await device.setAppearance("light");
	});

	test("Acceso", async ({ app, agent, screen }) => {
		await openFresh({ app });
		await screen.getByText("Ya tengo cuenta").waitFor();
		await compare(
			{ agent },
			`${top.none} Arriba a la izquierda está el logo de hoja con la palabra «Quipu», sin ser botón. En medio, una ilustración grande de cuerdas de colores con nudos (la onda de sonido de la animación ya se fue). Debajo, centrado, el título «Dilo y queda anotado.» y el texto «Tus gastos por voz, repartidos en sobres 50·30·20.». Abajo del todo, el botón principal «Empezar» y debajo el botón de texto «Ya tengo cuenta». No hay pestañas.`,
		);

		await screen.getByText("Ya tengo cuenta").tap();
		await screen.getByText("Hola de nuevo").waitFor();
		await compare(
			{ agent },
			`${top.back} Título «Hola de nuevo» y el texto «Sin contraseña: te enviamos un código a tu correo.». El campo «Correo» vacío y el botón principal «Enviarme un código».`,
		);

		await screen.getByRole("button", "Atrás").tap();
		await screen.getByText("Empezar").tap();
		await screen.getByText("Crea tu cuenta").waitFor();
		await compare(
			{ agent },
			`${top.back} Título «Crea tu cuenta» y el texto «Sin contraseña: te enviamos un código a tu correo.». Campos «Nombre» y «Correo». El botón principal «Continuar» pegado abajo, no arriba, y ninguna casilla.`,
		);

		const code = await sendCode({ app, screen });
		await compare(
			{ agent },
			`${top.back} Título «Revisa tu correo» y el texto «Enviamos un código de 6 dígitos a» con el correo en negrita. Seis casillas del código del mismo tamaño en una fila, con la casilla activa marcada por un borde oscuro. Debajo, «Se verifica solo al completar los 6 dígitos.» y el botón de texto gris «Reenviar código en …» alineado a la izquierda. No hay botón principal.`,
		);

		await typeCode({ screen }, code === "111111" ? "222222" : "111111");
		await screen.getByText("Código incorrecto.").waitFor();
		await compare(
			{ agent },
			`Debajo de las seis casillas aparece el aviso «Código incorrecto.» ${amber}.`,
		);

		await typeCode({ screen }, code);
		await screen.getByText("Antes de seguir").waitFor();
		await screen.getByText("Continuar").tap();
		await screen.getByText("Marca la casilla para continuar.").waitFor();
		await compare(
			{ agent },
			`${top.none} Una ilustración redonda con una cuerda sin nudos, el título centrado «Antes de seguir» y el texto «Quipu trabaja con tus ingresos y gastos. Para eso necesita tu permiso.». Abajo, una casilla sin marcar con «Tengo 18+ años, acepto los Términos y la Privacidad, y autorizo tratar mis datos económicos en Quipu.»; debajo, «Marca la casilla para continuar.» ${amber}; el botón principal «Continuar» y el botón de texto «Cerrar sesión». No hay pestañas.`,
		);
		await acceptTerms({ screen });
	});

	test("Configuración y primer día", async ({ app, agent, screen }) => {
		await setUp({ app, screen });
		await compare(
			{ agent },
			`${top.none} Arriba, la etiqueta en mayúsculas «ÚLTIMO PASO», el título «¿Cuánto ganas y cuánto tienes hoy?» y el texto «Dilo en una frase, por ejemplo: «gano 2500 y hoy tengo 800».». Un grupo de dos filas: «Ganas por ciclo» y «Tienes hoy», cada una con «S/ —» en gris. Debajo, «Lo usamos para calcular cuánto puedes gastar cada día. Puedes cambiarlo luego.». Abajo, pegados al borde, el botón redondeado «Hablar» con micrófono y a su lado un botón redondo de teclado. No hay pestañas.`,
		);

		await screen.getByRole("button", "Escribir").tap();
		await screen.getByText("Escríbelo").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «Escríbelo», los campos «Ganas por ciclo» y «Tienes hoy» vacíos, con «S/ 0.00» de ejemplo, y el botón principal «Confirmar».`,
		);

		await screen.getByRole("textbox", "Ganas por ciclo").fill("2500");
		await screen.getByRole("textbox", "Tienes hoy").fill("800");
		await screen.getByText("Confirmar").tap();
		await screen.getByText("Empezar").waitFor();
		await compare(
			{ agent },
			`${top.none} La etiqueta en mayúsculas «TU REPARTO», el título «Así se reparten tus S/ 2,500.00» y el texto «Cada vez que cobres, Quipu lo separa solo en tres sobres.». Una barra dividida en tres colores (azul 50%, naranja 30%, verde 20%). Tres filas con un punto de color, título, subtítulo y monto a la derecha: «Necesidades · 50%» «Comida, pasajes, servicios» S/ 1,250.00; «Gustos · 30%» «Salidas, antojos, suscripciones» S/ 750.00; «Ahorro · 20%» «Para tus metas» S/ 500.00. Debajo, «Puedes cambiar los porcentajes cuando quieras en Ajustes.». Abajo, pegado al borde inferior, el botón principal «Empezar».`,
		);

		await screen.getByText("Empezar").tap();
		await screen.getByRole("tab", "Inicio").waitFor();
		await compare(
			{ agent },
			`${top.none} Arriba el avatar con «E» y «Hola, ${name}». «PUEDES GASTAR HOY» con un monto en soles. Un cordón que cabe entero en el ancho de la pantalla, con un nudo por día del ciclo, los días pasados (si los hay; el día 1 no tiene) oscuros y hoy en arcilla, con «Día N de N» a la izquierda y «Quedan N días» (o «Queda 1 día») a la derecha. Una tarjeta «¿Para qué quieres ahorrar?» con los chips Viaje, Laptop y Emergencias y el botón de texto «Ahora no». «SOBRES» con Necesidades S/ 400.00 y Gustos S/ 240.00, ambas con la barra llena y «Alcanza todo el ciclo», y Ahorro S/ 160.00, que puede quedar en parte bajo un degradado del fondo. Abajo, ${dock}, con Inicio activa.`,
		);
	});

	test("Inicio, Movimientos y editar", async ({ app, agent, screen }) => {
		await startWithSpends({ app, screen });
		await screen.scrollTo("bottom");
		await compare(
			{ agent },
			"El final de Inicio: Ahorro S/ 160.00 sin barra con «Apartado». La sección «HOY» con el botón de texto «Ver todo» a la derecha y las filas «Cine» S/ 32.00 y «Taxi» S/ 12.50 con su punto de color, e «Ingreso» con +S/ 800.00 en verde. No hay sección «Por pagar».",
		);

		await screen.getByRole("tab", "Movimientos").tap();
		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
		await compare(
			{ agent },
			`${top.none} Arriba solo el título «Movimientos». Una fila de chips de filtro: «Todos» activo (fondo oscuro), «● Necesidades», «● Gustos» y «● Ahorro». Un solo grupo, «HOY», con el total S/ 44.50 a la derecha y tres filas: Cine S/ 32.00 en Gustos y Taxi S/ 12.50 en Necesidades, con el punto de color de su sobre, e «Ingreso» con +S/ 800.00 en verde. Debajo, «Desliza un movimiento a la izquierda para eliminarlo. Tócalo para editar.». Abajo, ${dock}, con Movimientos activa.`,
			lookAll,
		);

		await screen.getByRole("button", "Taxi, S/ 12.50").tap();
		await screen.getByText("Eliminar").waitFor();
		await compare(
			{ agent },
			`${top.sheet} «GASTO», el monto editable «S/ 12.50», el concepto editable «Taxi» y un control segmentado Necesidades | Gustos | Ahorro con Necesidades elegido, sin textos encimados. Abajo, el botón principal «Guardar» y el botón de texto «Eliminar» en ámbar, no en rojo.`,
		);
	});

	test("Hablar y Escribir", async ({ app, agent, device, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("button", "Hablar").tap();
		await screen.getByRole("button", "Terminar").waitFor();
		await compare(
			{ agent },
			`${top.sheet} Una hoja alta. Centrado, «ESCUCHANDO…» en mayúsculas pequeñas y una onda de barras verticales. Abajo, un botón redondo oscuro para terminar y el texto «Toca para terminar o haz una pausa».`,
		);

		await screen.getByText("Intentar de nuevo").waitFor({ timeout: 20_000 });
		await compare(
			{ agent },
			`${top.sheet} Un icono de micrófono tachado, el título centrado «No te escuché bien» y el texto «Habla cerca del teléfono o escríbelo.». Nada en rojo. Abajo, el botón principal «Intentar de nuevo» y el botón de texto «Escribir».`,
		);

		await screen.getByText("Escribir").tap();
		await screen.getByText("Escribe tu gasto").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «Escribe tu gasto» y una caja de texto de una línea con «Ej.: 18.50 tambo gustos» de ejemplo. Debajo, «Monto, qué fue y, si quieres, el sobre. Prueba:» y los chips «18.50 tambo gustos», «taxi 12» y «café 9.50». El botón principal «Continuar» se ve atenuado.`,
		);

		await screen.getByRole("textbox").fill("taxi 12 y pasaje");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Falta el monto de Pasaje.").waitFor();
		await compare(
			{ agent },
			`La hoja «Escribe tu gasto» con «taxi 12 y pasaje» en la caja. Justo debajo de la caja, «Falta el monto de Pasaje.» ${amber}.`,
		);

		await screen.getByRole("textbox").fill("18.50 tambo gustos");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Tambo").waitFor();
		await compare(
			{ agent },
			`${top.sheet} La caja con «18.50 tambo gustos». Debajo, «GASTO», el monto S/ 18.50, el concepto «Tambo» y un control segmentado Necesidades | Gustos | Ahorro con Gustos elegido, sin textos encimados. El botón principal «Guardar» activo.`,
		);

		await screen.getByRole("textbox").fill("Taxi 12.50, menú 15 y 8 de pasaje");
		await screen.getByText("Continuar").tap();
		await screen.getByText("Guardar todo").waitFor();
		await compare(
			{ agent },
			`${top.sheet} Sin título. Una cita «Taxi 12.50, menú 15 y 8 de pasaje». Tres filas con «Necesidades ⇅» debajo de cada nombre: Taxi S/ 12.50, Menú S/ 15.00 y Pasaje S/ 8.00, y una fila «Total» con S/ 35.50. Abajo, el botón principal «Guardar todo» y el botón de texto «Repetir».`,
		);

		await device.back();
		await typeLine({ screen }, "Tambo siempre en gustos");
		await screen.getByText("Guardar regla").waitFor();
		await compare(
			{ agent },
			`${top.sheet} Una cita «Tambo siempre en gustos», dos chips unidos por una flecha, «Tambo» y «● Gustos», el título centrado «¿Tambo siempre en Gustos?» y «Lo anotamos en Gustos cada vez que lo digas o escribas.». Abajo, el botón principal «Guardar regla» y el botón de texto «Cancelar».`,
		);
	});

	test("Ahorros y metas", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ahorros").tap();
		await screen.getByText("Nueva meta").tap();
		await screen.getByText("Crear meta").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «Nueva meta», el campo «¿Para qué?» con «Ej.: Viaje a Cusco» de ejemplo, el campo «¿Cuánto necesitas?» con «S/ 0.00» de ejemplo y el botón principal «Crear meta» atenuado.`,
		);

		await screen.getByRole("textbox", "¿Para qué?").fill("Viaje a Cusco");
		await screen.getByRole("textbox", "¿Cuánto necesitas?").fill("1200");
		await screen.getByText("Crear meta").tap();
		await noticeGone({ screen }, "Meta creada: Viaje a Cusco");
		await compare(
			{ agent },
			`${top.none} Arriba solo el título «Ahorros». Una tarjeta con «AHORRO GENERAL», S/ 160.00 y «Lo que apartas cada ciclo llega aquí. Pásalo a tus metas cuando quieras.». La sección «METAS» con S/ 0.00 a la derecha y la meta «Viaje a Cusco» con S/ 0.00 y chevrón, una barra vacía y «de S/ 1,200.00 · 0%» debajo. Un botón con borde «+ Nueva meta», más bajo que un botón principal. Abajo, ${dock}, con Ahorros activa.`,
			lookAll,
		);

		await screen.getByRole("button", "Viaje a Cusco").tap();
		await screen.getByText("+ S/ 50").tap();
		await screen.getByText("4% · te faltan S/ 1,150.00").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «Viaje a Cusco», «S/ 50.00 de S/ 1,200.00», una barra verde grande y «4% · te faltan S/ 1,150.00». La etiqueta «APORTAR DESDE AHORRO GENERAL · S/ 110.00» y los chips «+ S/ 20», «+ S/ 50» y «+ S/ 100». Abajo, el botón principal «Listo» y el botón de texto «Eliminar meta» en ámbar, no en rojo.`,
		);

		await screen.getByText("Eliminar meta").tap();
		await screen.getByText("Cancelar").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «¿Eliminar Viaje a Cusco?» y «Tiene S/ 50.00. ¿A dónde lo pasamos?». Dos opciones de radio: «Pasar a Ahorro general» «Sigue apartado para otra meta», elegida; y «Pasar a lo que puedes gastar» «Se suma a Gustos». Abajo, el botón principal «Eliminar meta» en ámbar, no en rojo, y el botón de texto «Cancelar».`,
		);
	});

	test("Ajustes y sus pantallas", async ({ app, agent, device, screen }) => {
		await startFirstDay({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Ciclo de cobro").waitFor();
		await compare(
			{ agent },
			`${top.none} Arriba solo el título «Ajustes». Un avatar grande con «E», «${name}» y su correo. Grupos con icono en cada fila: «TU DINERO» con «Ciclo de cobro» «Día 1 ›», «Sobres» «50 · 30 · 20 ›» y «Reglas» «0 ›»; «AUTOMÁTICO» con «Avisos del banco» y una pastilla «Plus»; «CUENTA» con «Quipu Plus ›», «Huella o rostro» con interruptor apagado y «Exportar mis datos» «CSV». Si el teléfono no tiene bloqueo de pantalla, «Huella o rostro» sale atenuado y debajo del grupo dice «Para usar tu huella o rostro, configura uno o un bloqueo de pantalla en tu teléfono.». No hay fila «Tema oscuro». Abajo, las pestañas con Ajustes activa y sin el botón «Hablar».`,
		);

		await screen.getByText("Ciclo de cobro").tap();
		await screen.getByText("¿Qué día cobras?").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «¿Qué día cobras?», «Tu ciclo empieza ese día cada mes.» y una cuadrícula con los días del 1 al 31, todos del mismo tamaño y alineados, con el 1 elegido. Abajo, el botón principal «Guardar».`,
		);

		await device.back();
		await screen.getByText("Sobres").tap();
		await screen.getByText("Guardar").waitFor();
		await compare(
			{ agent },
			`${top.back} El título «Sobres» y «Cómo se reparte cada sueldo de S/ 2,500.00.». Una barra dividida en tres colores. Un deslizador «● Necesidades 50%» con «S/ 1,250.00 por ciclo», otro «● Gustos 30%» con «S/ 750.00 por ciclo», y «● Ahorro 20%» con «Lo que queda: S/ 500.00 por ciclo» sin deslizador. Abajo, pegado al borde inferior, el botón principal «Guardar». No hay pestañas.`,
		);

		await screen.getByRole("button", "Atrás").tap();
		await screen.getByText("Quipu Plus").tap();
		await screen.getByText("Restaurar compra").waitFor();
		// The emulator has no Google Play account, so the plans may not load.
		await compare(
			{ agent },
			"Arriba a la izquierda hay solo un botón Cerrar con una X. Una ilustración pequeña de cuerdas con nudos, el título centrado «Quipu Plus», entero, sin letras cortadas, y «Más control, el mismo esfuerzo.». Tres filas con icono: «Pregúntale a tu plata sin límite», «Todas las reglas por comercio que quieras» y «Anota los avisos de tu banco». Abajo, el botón principal «Continuar» y el botón de texto «Restaurar compra». Entre las filas y el botón puede haber planes con su precio, un indicador de carga o el aviso ámbar «No pudimos cargar los planes. Inténtalo otra vez.»: cualquiera de los tres es correcto. Nada en rojo.",
		);

		await screen.getByRole("button", "Cerrar").tap();
		await screen.getByText("Ciclo de cobro").waitFor();
		await screen.scrollTo("bottom");
		await compare(
			{ agent },
			"El final de Ajustes: un grupo con «Cerrar sesión» y «Eliminar cuenta» en ámbar, no en rojo. Los enlaces «Términos · Privacidad · Libro de Reclamaciones».",
		);

		await screen.getByText("Cerrar sesión").tap();
		await screen.getByText("¿Cerrar sesión?").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «¿Cerrar sesión?» y «Tus movimientos quedan guardados. Vuelve a entrar cuando quieras.». Abajo, el botón principal «Cerrar sesión», que no es ámbar ni rojo, y el botón de texto «Cancelar».`,
		);

		await screen.getByText("Cancelar").tap();
		await screen.getByText("¿Cerrar sesión?").waitFor({ state: "hidden" });
		await screen.getByText("Eliminar cuenta").tap();
		await screen.getByText("Mantén presionado 2 segundos").waitFor();
		await compare(
			{ agent },
			`${top.sheet} El título «¿Eliminar tu cuenta?» y «Se borran tus movimientos, sobres y metas. No se puede deshacer.». Abajo, un botón «Mantén para eliminar» en ámbar, no en rojo, el texto «Mantén presionado 2 segundos» y el botón de texto «Cancelar».`,
		);
	});

	// Edzon chose neutral greys over the design's warm brown (2026-12-18), so that is what is checked. The
	// app follows the phone's theme.
	test("Tema oscuro", async ({ app, agent, device, screen }) => {
		const dark =
			"Todo está en tema oscuro: fondo gris neutro muy oscuro, sin tinte café ni azulado, con las hojas y tarjetas en un gris algo más claro y texto claro. Los acentos de marca siguen (arcilla, colores de los sobres, ámbar, verde). Ningún texto, icono, borde ni pastilla queda con colores del tema claro o con poco contraste.";
		await device.setAppearance("dark");
		await startWithSpends({ app, screen });
		await compare(
			{ agent },
			`${dark} Inicio con «PUEDES GASTAR HOY» (o «HOY TE PASASTE»), el cordón del ciclo, los sobres con sus barras de color, el botón «Hablar» en arcilla y las pestañas con Inicio activa.`,
		);

		await screen.getByRole("tab", "Movimientos").tap();
		await screen.getByRole("button", "Taxi, S/ 12.50").waitFor();
		await compare(
			{ agent },
			`${dark} Movimientos con los chips de filtro («Todos» activo), el grupo «HOY» con su total y cada fila con su punto de color.`,
		);

		await screen.getByRole("button", "Taxi, S/ 12.50").tap();
		await screen.getByText("Eliminar").waitFor();
		await compare(
			{ agent },
			`${dark} La hoja es un poco más clara que el fondo, con «GASTO», «S/ 12.50», «Taxi», el control Necesidades | Gustos | Ahorro con Necesidades elegido, «Guardar» y «Eliminar» en ámbar.`,
		);

		await device.back();
		await screen.getByRole("tab", "Ajustes").tap();
		await screen.getByText("Ciclo de cobro").waitFor();
		await compare(
			{ agent },
			`${dark} Ajustes con el avatar y los grupos «TU DINERO», «AUTOMÁTICO» y «CUENTA» con sus iconos.`,
		);

		// The open app changes with the phone.
		await device.setAppearance("light");
		await compare(
			{ agent },
			"Ajustes en tema claro: fondo crema claro y texto oscuro. Ningún texto, icono, tarjeta ni pastilla queda con colores del tema oscuro o con poco contraste.",
		);
	});
});
