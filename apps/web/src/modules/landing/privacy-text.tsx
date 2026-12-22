// Generated from Edzon's politica-privacidad.md (v2.1). Edit the text here.
import { TERMS_VERSION } from "@quipu/backend/shared/terms";

export function PrivacyText() {
	return (
		<>
			<h1>Política de Privacidad de Quipu</h1>
			<p>
				<strong>Versión:</strong> {TERMS_VERSION} (MVP)
				<br />
				<strong>Vigente desde:</strong> [FECHA DE VIGENCIA]
				<br />
				<strong>Versión anterior:</strong> 1.x (deja de aplicarse en esa fecha)
			</p>
			<blockquote>
				<p>
					Lee esta política antes de crear tu cuenta. Te explica qué datos personales recogemos,
					cómo los usamos (incluyendo funciones de voz e inteligencia artificial), con qué
					proveedores los compartimos, cuánto tiempo los guardamos y cómo ejercer tus derechos. Se
					rige por la <strong>Ley N.º 29733</strong>, Ley de Protección de Datos Personales del
					Perú, y su Reglamento, aprobado por el <strong>Decreto Supremo N.º 016-2024-JUS</strong>.
				</p>
			</blockquote>
			<hr />
			<h2>1. Responsable del tratamiento</h2>
			<p>El titular del banco de datos personales y responsable del tratamiento es:</p>
			<ul>
				<li>
					<strong>Nombre:</strong> Edzon Perez [APELLIDOS COMPLETOS], persona natural.
				</li>
				<li>
					<strong>RUC:</strong> 10748248621
				</li>
				<li>
					<strong>Domicilio:</strong> Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima,
					Lima
				</li>
				<li>
					<strong>Correo de contacto, privacidad y derechos ARCO:</strong> soportequipu@gmail.com
				</li>
				<li>
					<strong>Servicio:</strong> Quipu, aplicación de finanzas personales por sobres disponible
					en la web (<code>quipu-finance.app</code> y sus subdominios) y en la aplicación móvil{" "}
					<code>com.quipu.finance</code>.
				</li>
			</ul>
			<p>
				Quipu está dirigido únicamente a personas <strong>mayores de 18 años</strong> que residen en
				el <strong>Perú</strong>.
			</p>
			<h2>2. Banco de datos personales</h2>
			<p>
				Tus datos forman parte del banco de datos personales denominado{" "}
				<strong>«Usuarios de Quipu»</strong>, cuya inscripción y flujo transfronterizo ante la
				Autoridad Nacional de Protección de Datos Personales (ANPD) corresponden al código{" "}
				<strong>[CÓDIGO RNPDP]</strong>.
			</p>
			<h2>3. Qué datos personales recogemos</h2>
			<p>Recogemos únicamente los datos necesarios para que Quipu funcione:</p>
			<ul>
				<li>
					<strong>Datos de cuenta y acceso:</strong> tu nombre y tu correo electrónico. Al iniciar
					sesión con código de 6 dígitos o passkey (en la web), se registran tu identificador de
					sesión, dirección IP y tipo de navegador/dispositivo (<em>user-agent</em>) por seguridad.
					No almacenamos contraseñas.
				</li>
				<li>
					<strong>Datos financieros que tú registras:</strong> ingresos (frecuencia de pago, día de
					inicio de ciclo y monto), gastos, ahorros, sobres (porcentajes de Necesidades, Gustos y
					Ahorro), fechas, conceptos o notas que escribes, metas de ahorro y tus reglas
					personalizadas por comercio.
				</li>
				<li>
					<strong>Frases para el intérprete y vectores de búsqueda:</strong> cuando registras un
					movimiento o haces una consulta por texto o voz, procesamos la frase (máximo 300
					caracteres) para interpretarla y generamos representaciones matemáticas (
					<em>embeddings</em> o vectores) de los conceptos de tus movimientos para permitir
					búsquedas sobre tu historial (por ejemplo, «¿cuánto gasté en taxi este mes?»).
				</li>
				<li>
					<strong>Datos de suscripción (si contratas Quipu Plus):</strong> tu identificador de
					usuario de Quipu, correo (en web), plan contratado, estado de la suscripción y fecha de
					vencimiento o renovación.{" "}
					<strong>Nunca vemos ni guardamos los datos de tu tarjeta</strong>: los procesan
					directamente Google Play o Polar.sh.
				</li>
				<li>
					<strong>Datos del Libro de Reclamaciones (si presentas una hoja):</strong> tu nombre, DNI
					o CE, domicilio, teléfono, correo y lo que nos cuentas en la hoja. Si eres menor de edad,
					también los datos de tu padre, madre o representante.
				</li>
				<li>
					<strong>Datos técnicos de la app y la web:</strong> dirección IP, peticiones técnicas al
					servidor y, en la app móvil, identificador técnico de actualizaciones (Expo EAS Update) y
					datos técnicos mínimos para entregar actualizaciones y detectar fallas de arranque.
				</li>
			</ul>
			<h2>4. Qué datos NO recogemos o se quedan solo en tu teléfono</h2>
			<ul>
				<li>
					<strong>Voz / Audio:</strong> cuando usas el botón de micrófono para dictar un gasto o una
					pregunta, Quipu utiliza el sistema nativo de reconocimiento de voz de tu teléfono (en el
					propio dispositivo cuando el idioma español está descargado, o a través del servicio de
					reconocimiento de voz de Google en Android / Apple en iOS cuando no lo está).{" "}
					<strong>Quipu nunca graba, recibe ni almacena archivos de audio</strong>: solo recibe el
					texto transcrito.
				</li>
				<li>
					<strong>Huella digital / Face ID (biometría):</strong> si activas el bloqueo de la app, la
					verificación ocurre 100 % dentro del sistema de seguridad de tu teléfono. Quipu nunca
					recibe ni almacena tu huella ni tu rostro.
				</li>
				<li>
					<strong>Avisos del banco (solo Android, opcional, Quipu Plus):</strong> si activas el
					acceso a notificaciones en Android, Quipu lee únicamente las notificaciones de las apps
					bancarias o billeteras que tú elijas. La lista de apps seleccionadas y la detección
					inicial ocurren <strong>en tu teléfono</strong>. Las notificaciones de otras apps se
					ignoran y no salen de tu dispositivo. Ningún movimiento se guarda en nuestros servidores
					hasta que tú lo confirmes.
				</li>
				<li>
					<strong>Claves bancarias:</strong> Quipu nunca te pide contraseñas, tokens ni acceso a tu
					banca por internet.
				</li>
			</ul>
			<h2>5. Datos sensibles (ingresos económicos) y consentimiento</h2>
			<p>
				Conforme a la Ley N.º 29733 (artículo 2, numeral 5, y artículo 13, numeral 6), la
				información sobre tus ingresos económicos es considerada <strong>dato sensible</strong>. Por
				ello:
			</p>
			<ul>
				<li>
					Para tratar tus datos económicos solicitamos tu <strong>consentimiento expreso</strong> al
					momento de crear tu cuenta.
				</li>
				<li>
					El tratamiento de tus ingresos y movimientos es estrictamente necesario para calcular tus
					sobres y tu número diario; si decides no autorizarlo o revocas tu consentimiento, no
					podremos prestar el servicio y podrás eliminar tu cuenta de inmediato sin penalidad.
				</li>
				<li>
					La lectura de notificaciones bancarias en Android, el dictado por voz y el bloqueo
					biométrico son <strong>totalmente opcionales</strong>: puedes activar o desactivar cada
					uno en cualquier momento desde los ajustes de la app o de tu teléfono.
				</li>
			</ul>
			<h2>6. Para qué usamos tus datos y con qué base legal</h2>
			<table>
				<thead>
					<tr>
						<th>Finalidad</th>
						<th>Datos tratados</th>
						<th>Base legal (Ley N.º 29733)</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							Crear y administrar tu cuenta, enviarte códigos de acceso (OTP) y mantener tu sesión
						</td>
						<td>
							Nombre, correo electrónico, sesión, passkey (web), IP y <em>user-agent</em>
						</td>
						<td>Ejecución de la relación contractual (art. 14, num. 5)</td>
					</tr>
					<tr>
						<td>Prestar el servicio de presupuesto por sobres, ciclos, metas y reglas</td>
						<td>Datos financieros que registras</td>
						<td>
							Ejecución contractual y <strong>consentimiento expreso</strong> para datos sensibles
							(arts. 13.6 y 14.5)
						</td>
					</tr>
					<tr>
						<td>
							Interpretar tus frases (texto o voz transcrita) y responder consultas sobre tus
							movimientos mediante IA y búsqueda semántica
						</td>
						<td>
							Frases ingresadas (hasta 300 caracteres), conceptos de movimientos, reglas propias y
							vectores (<em>embeddings</em>)
						</td>
						<td>
							Ejecución contractual y <strong>consentimiento expreso</strong> (arts. 13.6 y 14.5)
						</td>
					</tr>
					<tr>
						<td>Detectar posibles movimientos desde avisos bancarios en Android (Quipu Plus)</td>
						<td>
							Avisos de las apps bancarias elegidas (procesados localmente) y movimientos que tú
							confirmas
						</td>
						<td>
							<strong>Consentimiento opcional</strong> (permiso del sistema Android + activación en
							la app)
						</td>
					</tr>
					<tr>
						<td>Gestionar Quipu Plus (activación, renovación, cancelación y soporte)</td>
						<td>Id de usuario, correo (web), plan, estado y fecha de vencimiento</td>
						<td>Ejecución contractual (art. 14, num. 5)</td>
					</tr>
					<tr>
						<td>
							Entregar actualizaciones de la app móvil y prevenir fallas o abusos (
							<em>rate limiting</em>)
						</td>
						<td>Identificador técnico de Expo EAS, IP, contadores de uso</td>
						<td>Ejecución contractual (art. 14, num. 5)</td>
					</tr>
					<tr>
						<td>
							Seguridad de la cuenta, control de sesiones y atención de reclamos o derechos ARCO
						</td>
						<td>
							IP, <em>user-agent</em>, correo y contenido de tu solicitud o reclamo
						</td>
						<td>
							Ejecución contractual y obligación legal (Ley 29733; Reglamento DS 016-2024-JUS, arts.
							46 y 47; Ley 29571)
						</td>
					</tr>
				</tbody>
			</table>
			<p>
				No vendemos tus datos personales, no los usamos para publicidad de terceros ni para tomar
				decisiones automatizadas que produzcan efectos jurídicos sobre ti.
			</p>
			<h2>7. Proveedores (encargados), otros destinatarios y transferencias internacionales</h2>
			<p>
				Para operar Quipu trabajamos con proveedores tecnológicos que tratan datos por nuestra
				cuenta y bajo nuestras instrucciones (encargados de tratamiento). La mayoría opera en{" "}
				<strong>Estados Unidos</strong> y centros de datos globales, lo que implica un{" "}
				<strong>flujo transfronterizo de datos personales</strong> fuera del Perú. Realizamos estas
				transferencias porque son necesarias para ejecutar la relación contractual contigo (Ley N.º
				29733, art. 15, num. 4), con acuerdos de tratamiento de datos (DPA) y medidas de seguridad y
				confidencialidad. Estas transferencias se declaran ante la ANPD bajo el código{" "}
				<strong>[CÓDIGO RNPDP]</strong>.
			</p>
			<table>
				<thead>
					<tr>
						<th>Proveedor</th>
						<th>Función</th>
						<th>Datos que recibe</th>
						<th>País / Región</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							<strong>Convex, Inc.</strong>
						</td>
						<td>
							Base de datos principal, servidor backend, búsqueda vectorial y autenticación (Better
							Auth)
						</td>
						<td>
							Nombre, correo, perfil, ciclos, movimientos, conceptos, vectores (<em>embeddings</em>
							), metas, reglas, estado de Plus, sesiones (IP y <em>user-agent</em>)
						</td>
						<td>[REGIÓN CONVEX — confirmar en dashboard: p. ej. Estados Unidos (AWS us-east-1)]</td>
					</tr>
					<tr>
						<td>
							<strong>OpenAI, L.L.C.</strong>
						</td>
						<td>
							Plataforma API de inteligencia artificial para interpretar tus frases de
							movimientos/consultas (<code>gpt-6-luna</code>) y generar vectores de búsqueda (
							<code>text-embedding-3-small</code>)
						</td>
						<td>
							Frases que escribes o dictas (ya transcritas a texto), conceptos/notas de tus
							movimientos y tus reglas de clasificación.{" "}
							<strong>
								Conforme a las políticas de la API de OpenAI, tus datos de API no se utilizan para
								entrenar sus modelos por defecto
							</strong>
						</td>
						<td>Estados Unidos</td>
					</tr>
					<tr>
						<td>
							<strong>Cloudflare, Inc.</strong>
						</td>
						<td>
							Alojamiento y entrega de la aplicación web y la landing, protección de red y registros
							técnicos
						</td>
						<td>Dirección IP, ubicación aproximada derivada de la IP y peticiones web</td>
						<td>Estados Unidos y red global</td>
					</tr>
					<tr>
						<td>
							<strong>Resend (Plus Five Five, Inc.)</strong>
						</td>
						<td>
							Envío de correos transaccionales (código de acceso de 6 dígitos y correos del Libro de
							Reclamaciones)
						</td>
						<td>Correo electrónico, contenido del correo y registro técnico de envío</td>
						<td>Estados Unidos</td>
					</tr>
					<tr>
						<td>
							<strong>RevenueCat, Inc.</strong>
						</td>
						<td>
							Sincronización y gestión técnica de suscripciones compradas en Google Play (Android)
						</td>
						<td>
							Identificador de usuario de Quipu, producto, estado y fechas de suscripción, datos
							técnicos como IP
						</td>
						<td>Estados Unidos</td>
					</tr>
					<tr>
						<td>
							<strong>Expo (650 Industries, Inc.)</strong>
						</td>
						<td>Entrega de actualizaciones de la app móvil (EAS Update)</td>
						<td>
							Identificador técnico de cliente, IP, datos técnicos del dispositivo y errores de
							arranque
						</td>
						<td>Estados Unidos</td>
					</tr>
				</tbody>
			</table>
			<p>
				<strong>Destinatarios que actúan como responsables independientes</strong> (tratan tus datos
				según sus propias políticas de privacidad):
			</p>
			<ul>
				<li>
					<strong>
						Google LLC (Google Play / Google Play Billing y reconocimiento de voz del sistema
						Android):
					</strong>{" "}
					gestiona la descarga de la app, los pagos de Quipu Plus en Android y, si tu teléfono no
					tiene reconocimiento de voz sin conexión instalado, la transcripción de voz a texto del
					sistema. Política: https://policies.google.com/privacy
				</li>
				<li>
					<strong>Apple Inc. (si usas iOS y reconocimiento de voz en red):</strong> gestiona el
					reconocimiento de voz del sistema cuando no opera en el dispositivo. Política:
					https://www.apple.com/legal/privacy/
				</li>
				<li>
					<strong>Polar Software, Inc. (Polar.sh):</strong> actúa como <em>Merchant of Record</em>{" "}
					en las compras de Quipu Plus realizadas en la web (cobra, emite el comprobante y gestiona
					los impuestos). Recibe tu correo, tu identificador de usuario de Quipu y los datos del
					plan; los datos de pago los procesa directamente su pasarela. Política:
					https://polar.sh/legal/privacy
				</li>
			</ul>
			<p>
				Solo entregaremos datos personales a autoridades administrativas o judiciales cuando una
				norma vigente o una orden válida así lo exija.
			</p>
			<h2>8. Plazo de conservación y eliminación</h2>
			<table>
				<thead>
					<tr>
						<th>Categoría de dato</th>
						<th>Plazo de conservación</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							Cuenta, perfil, ciclos, movimientos, vectores (<em>embeddings</em>), metas, reglas,
							passkeys y sesiones
						</td>
						<td>
							Mientras tu cuenta permanezca activa. Cuando eliminas tu cuenta desde la app o la web,{" "}
							<strong>los datos se eliminan de inmediato</strong> de nuestros sistemas activos (no
							hay periodo de espera).
						</td>
					</tr>
					<tr>
						<td>Respaldos técnicos del proveedor de base de datos</td>
						<td>
							Hasta su expiración automática según la política de copias de seguridad del proveedor,
							sin uso activo.
						</td>
					</tr>
					<tr>
						<td>Registros técnicos del servidor web (Cloudflare)</td>
						<td>Hasta 7 días.</td>
					</tr>
					<tr>
						<td>Registros de uso de la API de OpenAI (monitoreo de abuso)</td>
						<td>
							Según la política de retención estándar de la API de OpenAI (hasta 30 días, sin uso
							para entrenamiento).
						</td>
					</tr>
					<tr>
						<td>Registros de trazabilidad de accesos sobre datos personales</td>
						<td>
							<strong>2 años</strong> (Reglamento DS 016-2024-JUS, art. 46).
						</td>
					</tr>
					<tr>
						<td>Constancia de tus consentimientos y aceptaciones</td>
						<td>Mientras tengas cuenta.</td>
					</tr>
					<tr>
						<td>Hojas del Libro de Reclamaciones</td>
						<td>Según el plazo legal exigido por la normativa de protección al consumidor.</td>
					</tr>
					<tr>
						<td>Copias de los correos que te enviamos</td>
						<td>
							Hasta 7 días en nuestra base de datos y hasta 30 días en Resend, también si eliminas
							tu cuenta.
						</td>
					</tr>
					<tr>
						<td>Datos locales en tu teléfono (bancos elegidos y avisos por confirmar)</td>
						<td>
							Hasta que elimines tu cuenta desde la app, borres los datos de la app o la
							desinstales.
						</td>
					</tr>
				</tbody>
			</table>
			<h2>9. Tus derechos (ARCO y portabilidad) y cómo ejercerlos</h2>
			<p>
				Puedes ejercer gratuitamente tus derechos de{" "}
				<strong>
					información, acceso, rectificación, actualización, inclusión, cancelación o supresión,
					oposición y portabilidad
				</strong>
				, así como <strong>revocar</strong> tus consentimientos.
			</p>
			<p>
				<strong>Opciones directas de autoservicio:</strong>
			</p>
			<ul>
				<li>
					<strong>Exportar tus datos (CSV):</strong> desde la app móvil en{" "}
					<em>Ajustes {">"} Exportar mis datos</em> (gratuito en cualquier plan).
				</li>
				<li>
					<strong>Eliminar tu cuenta y datos al instante:</strong> desde la app móvil (
					<em>Ajustes {">"} Eliminar cuenta</em>), desde la web (
					<em>Ajustes {">"} Eliminar cuenta</em>) o directamente en{" "}
					<code>https://quipu-finance.app/eliminar-cuenta</code>.
				</li>
			</ul>
			<p>
				<strong>Por correo electrónico:</strong>
			</p>
			<ul>
				<li>
					Escribe a <strong>soportequipu@gmail.com</strong> desde el correo registrado en tu cuenta
					indicando tu nombre, el derecho que deseas ejercer y tu solicitud concreta. Si actúas en
					representación de otra persona, adjunta la acreditación correspondiente.
				</li>
			</ul>
			<p>
				<strong>
					Plazos máximos de respuesta (en días hábiles, contados desde el día siguiente a tu
					solicitud):
				</strong>
			</p>
			<table>
				<thead>
					<tr>
						<th>Derecho</th>
						<th>Plazo máximo</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>Información</td>
						<td>8 días hábiles</td>
					</tr>
					<tr>
						<td>Acceso y portabilidad</td>
						<td>20 días hábiles</td>
					</tr>
					<tr>
						<td>Rectificación, actualización, inclusión, cancelación o supresión, y oposición</td>
						<td>10 días hábiles</td>
					</tr>
				</tbody>
			</table>
			<ul>
				<li>
					Si falta información para atender tu pedido, te la solicitaremos dentro de los 7 días
					hábiles y tendrás 10 días hábiles para subsanar (el plazo queda suspendido mientras
					tanto).
				</li>
				<li>
					Salvo el derecho de información, podemos ampliar el plazo una sola vez por un periodo
					igual, comunicándote el motivo antes del vencimiento.
				</li>
				<li>
					Si no estás conforme con nuestra respuesta, puedes acudir a la{" "}
					<strong>Autoridad Nacional de Protección de Datos Personales (ANPD)</strong> del
					Ministerio de Justicia y Derechos Humanos (https://www.gob.pe/anpd).
				</li>
			</ul>
			<h2>10. Seguridad y notificación de incidentes</h2>
			<p>
				Aplicamos medidas técnicas y organizativas proporcionales al riesgo: cifrado en tránsito
				(TLS), autenticación sin contraseñas (código temporal OTP con límite de intentos y passkeys
				en web), aislamiento de datos por usuario en cada consulta del servidor y límites de tasa (
				<em>rate limiting</em>).
			</p>
			<p>
				Si ocurre un incidente de seguridad que afecte tus datos personales de manera relevante:
			</p>
			<ul>
				<li>
					lo notificaremos a la <strong>ANPD dentro de las 48 horas</strong> de haber tomado
					conocimiento;
				</li>
				<li>cuando corresponda, lo notificaremos al Centro Nacional de Seguridad Digital; y</li>
				<li>
					si el incidente te afecta,{" "}
					<strong>te informaremos directamente dentro de las 48 horas</strong> en lenguaje claro,
					indicando las medidas adoptadas y las recomendaciones para protegerte.
				</li>
			</ul>
			<h2>11. Cookies y almacenamiento local</h2>
			<p>
				En el MVP actual de Quipu usamos{" "}
				<strong>únicamente elementos técnicos estrictamente necesarios</strong>:
			</p>
			<ul>
				<li>
					<strong>Cookie de sesión (Better Auth):</strong> mantiene tu sesión iniciada de forma
					segura en la web.
				</li>
				<li>
					<strong>
						Almacenamiento local de tema (<code>quipu-theme</code>):
					</strong>{" "}
					recuerda si prefieres modo claro u oscuro.
				</li>
			</ul>
			<p>
				<strong>No usamos cookies de analítica, publicidad ni rastreo de terceros.</strong> Si en el
				futuro incorporamos cookies no esenciales, te pediremos consentimiento previo y verificable
				con una opción clara para rechazarlas.
			</p>
			<h2>12. Menores de edad</h2>
			<p>
				Quipu es exclusivo para mayores de 18 años. No recogemos intencionalmente datos de menores
				de edad. Si eres padre, madre o tutor y crees que un menor creó una cuenta, escríbenos a{" "}
				<strong>soportequipu@gmail.com</strong> para eliminarla de inmediato.
			</p>
			<h2>13. Cambios a esta Política de Privacidad</h2>
			<ul>
				<li>
					Si realizamos cambios relevantes (nuevas finalidades, nuevas categorías de datos o nuevos
					proveedores), publicaremos la nueva versión con su fecha y{" "}
					<strong>te avisaremos por correo y en la app con al menos 30 días de anticipación</strong>
					.
				</li>
				<li>
					Cuando la ley lo requiera, te pediremos un nuevo consentimiento expreso. Seguir usando
					Quipu no se considera aceptación tácita.
				</li>
				<li>Versiones anteriores: [ENLACE AL HISTORIAL].</li>
			</ul>
			<h2>14. Contacto</h2>
			<p>
				<strong>Edzon Perez [APELLIDOS COMPLETOS]</strong>
				<br />
				RUC: 10748248621
				<br />
				Domicilio: Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima, Lima
				<br />
				Correo: soportequipu@gmail.com
			</p>
		</>
	);
}
