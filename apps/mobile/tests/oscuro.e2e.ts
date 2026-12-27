import { test } from "@e2e-dev/mobile";
import { look, lookAll, startWithSpends, top } from "./support";

// Pantallas «Tema oscuro» del diseño: Inicio, una hoja, Movimientos y Ajustes, con contraste AA en
// todo. Edzon chose neutral greys over the design's warm brown (2026-12-18), so that is what is
// checked. The app follows the phone's theme.
test.describe("Tema oscuro", { tags: ["oscuro"] }, () => {
	const dark =
		"Todo está en tema oscuro: fondo gris neutro muy oscuro, sin tinte café ni azulado, con las hojas y tarjetas en un gris algo más claro y texto claro. Los acentos de marca siguen (arcilla, colores de los sobres, ámbar, verde). Ningún texto, icono, borde ni pastilla queda con colores del tema claro o con poco contraste.";

	test.beforeEach(async ({ app, device, screen }) => {
		await device.setAppearance("dark");
		await startWithSpends({ app, screen });
	});

	// The device keeps its theme between tests.
	test.afterEach(async ({ device }) => {
		await device.setAppearance("light");
	});

	test("Cambiar el tema del teléfono cambia la app abierta", async ({ agent, device }) => {
		await device.setAppearance("light");

		await agent.assert(
			`${top.none} Inicio en tema claro: fondo crema claro y texto oscuro. Ningún texto, icono, tarjeta ni pastilla queda con colores del tema oscuro o con poco contraste.`,
			look,
		);
	});

	test("Inicio oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Inicio").tap();

		await agent.assert(
			`${top.none} ${dark} Inicio con «PUEDES GASTAR HOY», el cordón del ciclo, los sobres con sus barras de color, el botón «Hablar» en arcilla y las pestañas con Inicio activa.`,
			look,
		);

		await screen.scrollTo("bottom");
		await agent.assert(
			`${dark} El final de Inicio, con «HOY» y las filas Cine, Taxi e Ingreso.`,
			look,
		);
	});

	test("Editar oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Inicio").tap();

		await screen.scrollTo("bottom");
		await screen.getByText("Taxi").tap();

		await screen.getByText("Eliminar").waitFor();
		await agent.assert(
			`${top.sheet} ${dark} La hoja es un poco más clara que el fondo, con «GASTO», «S/ 12.50», «Taxi», el control Necesidades | Gustos | Ahorro con Necesidades elegido, «Guardar» y «Eliminar» en ámbar.`,
			look,
		);
	});

	test("Movimientos oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Movimientos").tap();

		await screen.getByText("Cine").waitFor();
		await agent.assert(
			`${top.none} ${dark} Movimientos con los chips de filtro («Todos» activo), los grupos por día con sus totales y cada fila con su punto de color.`,
			lookAll,
		);
	});

	test("Ajustes oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Ajustes").tap();

		await screen.getByText("Ciclo de cobro").waitFor();
		await agent.assert(
			`${top.none} ${dark} Ajustes con el avatar, los grupos «TU DINERO», «AUTOMÁTICO» y «CUENTA» con sus iconos.`,
			look,
		);

		await screen.scrollTo("bottom");
		await agent.assert(
			`${dark} El final de Ajustes, con «Cerrar sesión» y «Eliminar cuenta» en ámbar.`,
			look,
		);
	});
});
