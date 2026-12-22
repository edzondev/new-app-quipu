// Generated from Edzon's eliminacion-datos.md (v2.1). Edit the text here.
import { DELETE_ACCOUNT_URL, EFFECTIVE_DATE, PROVIDER } from "@quipu/backend/shared/legal";

export function AccountDeletionText() {
	return (
		<>
			<h1>Privacidad y Eliminación de Cuenta y Datos — Quipu</h1>
			<p>
				<strong>Última actualización:</strong> {EFFECTIVE_DATE}
				<br />
				<strong>Titular del servicio:</strong> {PROVIDER.name} (RUC: {PROVIDER.ruc})
				<br />
				<strong>Contacto de privacidad:</strong> {PROVIDER.email}
			</p>
			<p>
				En Quipu tienes el control total sobre tus datos personales y financieros. Aquí te
				explicamos en simple cómo eliminar tu cuenta, qué se borra exactamente y cómo ejercer tus
				derechos de privacidad.
			</p>
			<hr />
			<h2>1. Cómo eliminar tu cuenta y tus datos</h2>
			<p>
				La eliminación en Quipu es <strong>inmediata e irreversible</strong> (no hay periodo de
				espera). Puedes hacerlo por cualquiera de estas tres vías:
			</p>
			<ol>
				<li>
					<strong>Desde la app móvil (Android / iOS):</strong>
					<br />
					Abre Quipu {">"} ve a <strong>Ajustes</strong> {">"} toca <strong>Eliminar cuenta</strong>{" "}
					{">"} mantén presionado el botón <strong>«Mantén para eliminar»</strong> durante 2
					segundos.
				</li>
				<li>
					<strong>Desde la web (sin tener que instalar la app):</strong>
					<br />
					Inicia sesión en <strong>{DELETE_ACCOUNT_URL}</strong> y confirma en el botón{" "}
					<strong>«Eliminar cuenta»</strong>.
				</li>
				<li>
					<strong>Por correo electrónico (si no puedes entrar a tu cuenta):</strong>
					<br />
					Escríbenos a <strong>{PROVIDER.email}</strong> desde el correo asociado a tu cuenta con el
					asunto <em>«Solicitud de eliminación de cuenta»</em>. Atenderemos tu pedido en un plazo
					máximo de <strong>10 días hábiles</strong> (conforme a la Ley N.º 29733).
				</li>
			</ol>
			<blockquote>
				<p>
					<strong>Importante si tienes Quipu Plus activo:</strong>
				</p>
				<ul>
					<li>
						<strong>Si contrataste en la web (Polar):</strong> al eliminar tu cuenta, Quipu cancela
						tu perfil de cliente en Polar automáticamente para evitar cobros futuros.
					</li>
					<li>
						<strong>Si contrataste en Google Play (Android):</strong> Quipu no tiene acceso para
						cancelar suscripciones dentro de tu cuenta de Google.{" "}
						<strong>
							Cancela primero tu suscripción en Google Play {">"} Pagos y suscripciones {">"}{" "}
							Suscripciones
						</strong>{" "}
						antes de eliminar tu cuenta.
					</li>
				</ul>
			</blockquote>
			<hr />
			<h2>2. Qué datos se eliminan de inmediato</h2>
			<p>Al confirmar la eliminación de tu cuenta, borramos de nuestros sistemas activos:</p>
			<ul>
				<li>
					Tu cuenta de usuario (nombre, correo electrónico, sesiones activas, passkeys y códigos de
					verificación).
				</li>
				<li>
					Tu perfil, la constancia de los Términos y la Política de Privacidad que aceptaste, y tu
					configuración de ciclo de pago y sobres.
				</li>
				<li>
					Todos tus ciclos y movimientos registrados (ingresos, gastos, ahorros y sus
					notas/conceptos).
				</li>
				<li>
					Todos los vectores de búsqueda (<em>embeddings</em>) generados para tus movimientos.
				</li>
				<li>Todas tus metas de ahorro y reglas propias por comercio.</li>
				<li>Tu registro de estado de suscripción en nuestra base de datos.</li>
			</ul>
			<p>
				Los datos locales guardados en tu teléfono (como la lista de bancos seleccionados para
				notificaciones) se borran al eliminar tu cuenta desde la app o al desinstalarla.
			</p>
			<hr />
			<h2>3. Qué datos pueden conservarse temporalmente (y por qué)</h2>
			<p>
				Incluso después de eliminar tu cuenta, ciertos registros mínimos pueden conservarse por
				plazos limitados únicamente por obligación legal o razones técnicas de terceros:
			</p>
			<ul>
				<li>
					<strong>Comprobantes e impuestos (Polar / Google Play):</strong> los datos de facturación
					y transacciones de pago que procesan Google Play o Polar.sh se conservan según sus propias
					obligaciones legales y tributarias.
				</li>
				<li>
					<strong>Registros de seguridad y trazabilidad:</strong> logs técnicos del servidor web
					(hasta 7 días en Cloudflare) y registros de trazabilidad exigidos por el Reglamento de la
					Ley N.º 29733 (hasta 2 años).
				</li>
				<li>
					<strong>Respaldos automáticos de infraestructura:</strong> copias de seguridad cifradas
					del proveedor de base de datos, que expiran automáticamente sin uso activo.
				</li>
				<li>
					<strong>Reclamos:</strong> si presentaste una hoja en el Libro de Reclamaciones, por el
					plazo que exige la ley peruana.
				</li>
				<li>
					<strong>Copias de los correos que te enviamos:</strong> hasta 7 días en nuestra base de
					datos y hasta 30 días en Resend, el servicio que los envía.
				</li>
			</ul>
			<hr />
			<h2>4. Cómo exportar tus datos antes de irte</h2>
			<p>Si quieres conservar una copia de tu historial antes de eliminar tu cuenta:</p>
			<ul>
				<li>
					En la app móvil, ve a <strong>Ajustes {">"} Exportar mis datos</strong> para descargar
					gratis un archivo <strong>CSV</strong> con tus movimientos.
				</li>
				<li>
					También puedes solicitar la exportación completa de tus datos (derecho de acceso y
					portabilidad) escribiendo a <strong>{PROVIDER.email}</strong>; respondemos en un plazo
					máximo de <strong>20 días hábiles</strong>.
				</li>
			</ul>
			<hr />
			<h2>5. Resumen rápido de privacidad de datos en Quipu</h2>
			<ul>
				<li>
					<strong>Sin conexión bancaria:</strong> Quipu nunca pide tus claves de banco ni entra a
					tus cuentas.
				</li>
				<li>
					<strong>Voz sin grabaciones:</strong> el dictado por voz usa el reconocimiento de tu
					teléfono; Quipu solo recibe texto y nunca guarda audios.
				</li>
				<li>
					<strong>Huella/rostro 100 % local:</strong> el bloqueo biométrico nunca sale de tu
					teléfono.
				</li>
				<li>
					<strong>IA sin entrenamiento:</strong> las frases que envías al intérprete de IA (API de
					OpenAI) se usan solo para entender tu movimiento o consulta; no se usan para entrenar
					modelos por defecto.
				</li>
				<li>
					<strong>Sin publicidad ni rastreo:</strong> no vendemos tus datos ni usamos cookies
					publicitarias.
				</li>
			</ul>
			<p>
				Para el detalle completo, revisa nuestra <a href="/privacidad">Política de Privacidad</a> y
				nuestros <a href="/terminos">Términos y Condiciones</a>.
			</p>
		</>
	);
}
