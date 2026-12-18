import { test } from "@e2e-dev/mobile";
import { look, sendCode, top } from "./support";

// Pantallas «01 · Acceso» del diseño: Bienvenida, Crear cuenta, Código, Huella o rostro y Entrar.
test.describe("Acceso", { tags: ["acceso"] }, () => {
	test("Bienvenida se ve como el diseño", async ({ app, agent, screen }) => {
		await app.open();
		await screen.getByText("Ya tengo cuenta").waitFor();

		await agent.assert(
			`${top.none} Arriba a la izquierda está el logo de hoja con la palabra «Quipu», sin ser botón. En medio, una ilustración grande de cuerdas de colores con nudos (la onda de sonido de la animación ya se fue). Debajo, centrado, el título «Dilo y queda anotado.» y el texto «Tus gastos por voz, repartidos en sobres 50·30·20.». Abajo del todo, el botón principal «Empezar» y debajo el botón de texto «Ya tengo cuenta». No hay pestañas.`,
			look,
		);
	});

	test("Crear cuenta se ve como el diseño", async ({ app, agent, screen }) => {
		await app.open();
		await screen.getByText("Empezar").tap();
		await screen.getByText("Crea tu cuenta").waitFor();

		await agent.assert(
			`${top.back} Título «Crea tu cuenta» y el texto «Sin contraseña: te enviamos un código a tu correo.». Campos «Nombre» y «Correo». Abajo, una casilla sin marcar con «Tengo 18+ años, acepto los Términos y la Privacidad, y autorizo tratar mis datos económicos en Quipu.» y el botón principal «Continuar» pegado abajo, no arriba.`,
			look,
		);
	});

	test("Crear cuenta avisa en ámbar sin la casilla", async ({ app, agent, screen }) => {
		await app.open();
		await screen.getByText("Empezar").tap();

		await screen.getByText("Continuar").tap();

		await agent.assert(
			"Sobre el botón «Continuar» aparece el texto «Marca la casilla para continuar.» en color ámbar (naranja oscuro), nunca en rojo, y sin ningún aviso flotante ni diálogo.",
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

	test("Huella o rostro se ve como el diseño", async ({ app, agent, screen }) => {
		const code = await sendCode({ app, screen });

		await screen.getByRole("textbox", "Código de 6 dígitos").fill(code);

		await screen.getByText("Activar").waitFor();
		await agent.assert(
			`${top.back} Un círculo grande con una huella. Debajo, centrados, el título «Entra con tu huella o rostro» y el texto «Una llave de acceso en este teléfono. Sin contraseñas que recordar.». Abajo del todo, pegados al borde inferior y no arriba, el botón principal «Activar» y el botón de texto «Ahora no».`,
			look,
		);
	});

	test("Entrar se ve como el diseño", async ({ app, agent, screen }) => {
		await app.open();
		await screen.getByText("Ya tengo cuenta").tap();
		await screen.getByText("Hola de nuevo").waitFor();

		await agent.assert(
			`${top.back} Título «Hola de nuevo» y el texto «Entra en un toque con tu huella o rostro.». El botón principal con icono de huella «Entrar con huella o rostro». Una línea divisoria con «o con tu correo», el campo «Correo» y el botón secundario «Enviarme un código».`,
			look,
		);
	});
});
