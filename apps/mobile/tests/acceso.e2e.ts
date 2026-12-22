import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { enter, look, openFresh, sendCode, top } from "./support";

// Pantallas «01 · Acceso» del diseño: Bienvenida, Crear cuenta, Código y Entrar. Y «Antes de seguir»,
// del artifact «Quipu · Antes de seguir».
test.describe("Acceso", { tags: ["acceso"] }, () => {
	test("Bienvenida se ve como el diseño", async ({ app, agent, screen }) => {
		await openFresh({ app });
		await screen.getByText("Ya tengo cuenta").waitFor();

		await agent.assert(
			`${top.none} Arriba a la izquierda está el logo de hoja con la palabra «Quipu», sin ser botón. En medio, una ilustración grande de cuerdas de colores con nudos (la onda de sonido de la animación ya se fue). Debajo, centrado, el título «Dilo y queda anotado.» y el texto «Tus gastos por voz, repartidos en sobres 50·30·20.». Abajo del todo, el botón principal «Empezar» y debajo el botón de texto «Ya tengo cuenta». No hay pestañas.`,
			look,
		);
	});

	test("Crear cuenta se ve como el diseño", async ({ app, agent, screen }) => {
		await openFresh({ app });
		await screen.getByText("Empezar").tap();
		await screen.getByText("Crea tu cuenta").waitFor();

		await agent.assert(
			`${top.back} Título «Crea tu cuenta» y el texto «Sin contraseña: te enviamos un código a tu correo.». Campos «Nombre» y «Correo». El botón principal «Continuar» pegado abajo, no arriba, y ninguna casilla.`,
			look,
		);
	});

	test("Código se ve como el diseño", async ({ app, agent, screen }) => {
		await sendCode({ app, screen });

		await agent.assert(
			`${top.back} Título «Revisa tu correo» y el texto «Enviamos un código de 6 dígitos a» con el correo en negrita. Seis casillas del código del mismo tamaño en una fila, con la casilla activa marcada por un borde oscuro. Debajo, «Se verifica solo al completar los 6 dígitos.» y el botón de texto gris «Reenviar código en …» alineado a la izquierda. No hay botón principal.`,
			look,
		);
	});

	test("Un código equivocado avisa en ámbar", async ({ app, agent, screen }) => {
		const code = await sendCode({ app, screen });

		await screen
			.getByRole("textbox", "Código de 6 dígitos")
			.fill(code === "000000" ? "111111" : "000000");

		await screen.getByText("Código incorrecto.").waitFor();
		await agent.assert(
			"Debajo de las seis casillas aparece el aviso «Código incorrecto.» en color ámbar (naranja oscuro), nunca en rojo, y sin ningún aviso flotante ni diálogo.",
			look,
		);
	});

	test("Antes de seguir se ve como el diseño", async ({ app, agent, screen }) => {
		await enter({ app, screen });

		await agent.assert(
			`${top.none} Una ilustración redonda con una cuerda sin nudos, el título centrado «Antes de seguir» y el texto «Quipu trabaja con tus ingresos y gastos. Para eso necesita tu permiso.». Abajo, una casilla sin marcar con «Tengo 18+ años, acepto los Términos y la Privacidad, y autorizo tratar mis datos económicos en Quipu.», el botón principal «Continuar» y debajo el botón de texto «Cerrar sesión». No hay pestañas.`,
			look,
		);
	});

	test("Antes de seguir avisa en ámbar sin la casilla", async ({ app, agent, screen }) => {
		await enter({ app, screen });

		await screen.getByText("Continuar").tap();

		await agent.assert(
			"Sobre el botón «Continuar» aparece el texto «Marca la casilla para continuar.» en color ámbar (naranja oscuro), nunca en rojo, y sin ningún aviso flotante ni diálogo.",
			look,
		);
	});

	test("Cerrar sesión en Antes de seguir vuelve a Bienvenida", async ({ app, screen }) => {
		await enter({ app, screen });

		await screen.getByText("Cerrar sesión").tap();

		await expect(screen.getByText("Dilo y queda anotado.")).toBeVisible();
	});

	test("Entrar se ve como el diseño", async ({ app, agent, screen }) => {
		await openFresh({ app });
		await screen.getByText("Ya tengo cuenta").tap();
		await screen.getByText("Hola de nuevo").waitFor();

		await agent.assert(
			`${top.back} Título «Hola de nuevo» y el texto «Sin contraseña: te enviamos un código a tu correo.». El campo «Correo» vacío y el botón principal «Enviarme un código».`,
			look,
		);
	});
});
