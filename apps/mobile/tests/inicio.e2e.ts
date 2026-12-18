import { test } from "@e2e-dev/mobile";
import { account, look, lookAll, signIn, startFirstDay, top } from "./support";

// Pantallas «03 · Inicio» del diseño: Inicio, Primer día, Sin conexión y Widget y atajos.
// The amounts are the example account's; the day of the cycle depends on the date, so it is only shape.
test.describe("Inicio", { tags: ["inicio"] }, () => {
	// The device keeps its network between tests: «Sin conexión» cuts it. Airplane mode, because
	// turning off the Wi-Fi alone leaves the emulator on mobile data.
	test.afterEach(async ({ device }) => {
		await device.setAirplaneMode(false);
	});

	const dock =
		"Abajo, sobre las pestañas, el botón redondeado «Hablar» con micrófono y a su lado un botón redondo de teclado, con un degradado del fondo encima. Debajo, las pestañas Inicio, Movimientos, Ahorros y Ajustes con icono, e Inicio activa, con su icono en arcilla.";

	test("Inicio se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await agent.assert(
			`${top.none} Arriba solo una fila con un avatar redondo con «E» y el texto «Hola, ${account.name}», sin iconos ni botones. Debajo, la etiqueta en mayúsculas «PUEDES GASTAR HOY» y un monto muy grande en soles con «S/» pequeño y decimales más pequeños. Un cordón de 30 nudos con los días pasados oscuros y hoy en arcilla, con «Día N de 30» a la izquierda y «Quedan N días» a la derecha. La sección «SOBRES» con Necesidades S/ 1,016.48 «Alcanza todo el ciclo», Gustos S/ 492.50 con su barra, y Ahorro S/ 720.00 sin barra con «Apartado · S/ 1,090.00 en metas». La sección «POR PAGAR» con «Celular», su vencimiento y S/ 50.00, y un botón pequeño «Pagar». La sección «HOY» con el botón de texto «Ver todo» a la derecha, y las filas «Café» S/ 9.50 y «Taxi» S/ 12.50 con su punto de color. ${dock}`,
			lookAll,
		);
	});

	test("Primer día se ve como el diseño", async ({ app, agent, screen }) => {
		await startFirstDay({ app, screen });
		await agent.assert(
			`${top.none} Arriba el avatar con «E» y «Hola, ${account.name}». «PUEDES GASTAR HOY» con S/ 21.33, «Día 1 de 30» y «Quedan 30 días». Una tarjeta «¿Para qué quieres ahorrar?» con los chips Viaje, Laptop y Emergencias y el botón de texto «Ahora no». «SOBRES» con Necesidades S/ 400.00 «Alcanza 10 días», Gustos S/ 240.00 «Alcanza 6 días», ambas con la barra llena a un tercio, y Ahorro S/ 160.00 «Apartado». No hay sección «Por pagar». «HOY» sin «Ver todo» y el texto «Aún no anotas nada hoy. Toca Hablar y di, por ejemplo: «20 soles en almuerzo».». ${dock}`,
			lookAll,
		);
	});

	test("Sin conexión se ve como el diseño", async ({ app, device, agent, screen }) => {
		await device.setAirplaneMode(true);
		await signIn({ app, screen });
		await agent.assert(
			`${top.none} Igual que Inicio, y en la fila de arriba, después de «Hola, ${account.name}», una pastilla ámbar con un icono de wifi tachado y el texto «Sin conexión», que no es un botón.`,
			look,
		);
	});

	test("Widget y atajos se ve como el diseño", async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await agent.act(
			"Ve a la pantalla de inicio de Android y mantén presionado el icono de Quipu para abrir sus atajos",
		);

		await agent.assert(
			"Sobre el icono de Quipu (una hoja) aparece el menú de atajos con «Registrar por voz» con micrófono y «Escribir un gasto» con teclado.",
			look,
		);
	});
});
