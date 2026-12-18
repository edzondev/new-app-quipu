import { test } from "@e2e-dev/mobile";
import { look, lookAll, signIn, top } from "./support";

// Pantallas «Tema oscuro» del diseño: Inicio, Anotado, Movimientos y Ajustes, con contraste AA en
// todo. Edzon chose neutral greys over the design's warm brown (2026-12-18), so that is what is
// checked. The theme is turned on from Ajustes.
test.describe("Tema oscuro", { tags: ["oscuro"] }, () => {
	const dark =
		"Todo está en tema oscuro: fondo gris neutro muy oscuro, sin tinte café ni azulado, con las hojas y tarjetas en un gris algo más claro y texto claro. Los acentos de marca siguen (arcilla, colores de los sobres, ámbar, verde). Ningún texto, icono, borde ni pastilla queda con colores del tema claro o con poco contraste.";

	test.beforeEach(async ({ app, agent, screen }) => {
		await signIn({ app, screen });
		await screen.getByRole("tab", "Ajustes").tap();
		await agent.act("Enciende el interruptor «Tema oscuro» en Ajustes");
		await screen.getByRole("switch", "Tema oscuro", { checked: true }).waitFor();
	});

	test("Inicio oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Inicio").tap();

		await screen.getByText("Café").waitFor();
		await agent.assert(
			`${top.none} ${dark} Inicio con «PUEDES GASTAR HOY», el cordón del ciclo, los sobres con sus barras de color, «POR PAGAR», «HOY», el botón «Hablar» en arcilla y las pestañas con Inicio activa.`,
			lookAll,
		);
	});

	test("Anotado oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Inicio").tap();

		await screen.getByLabel("Hablar").tap();

		await screen.getByText("Deshacer").waitFor({ timeout: 10_000 });
		await agent.assert(
			`${top.sheet} ${dark} La hoja es un poco más clara que el fondo, con «ANOTADO» en verde, «S/ 35.00», «Almuerzo con amigos», el control Necesidades | Gustos | Ahorro con Gustos elegido, «Listo» y «Deshacer».`,
			look,
		);
	});

	test("Movimientos oscuro se ve como el diseño", async ({ agent, screen }) => {
		await screen.getByRole("tab", "Movimientos").tap();

		await screen.getByText("Mercado").waitFor();
		await agent.assert(
			`${top.none} ${dark} Movimientos con los chips de filtro («Todos» activo), los grupos por día con sus totales y cada fila con su punto de color.`,
			lookAll,
		);
	});

	test("Ajustes oscuro se ve como el diseño", async ({ agent }) => {
		await agent.assert(
			`${top.none} ${dark} Ajustes con el avatar, los grupos «TU DINERO», «AUTOMÁTICO» y «CUENTA» con sus iconos, «Tema oscuro» encendido, y «Cerrar sesión» y «Eliminar cuenta» en ámbar.`,
			lookAll,
		);
	});
});
