// Generated from Edzon's terminos.md (v2.1). Edit the text here.
import { TERMS_VERSION } from "@quipu/backend/shared/terms";

export function TermsText() {
	return (
		<>
			<h1>Términos y Condiciones de Uso de Quipu</h1>
			<p>
				<strong>Versión:</strong> {TERMS_VERSION} (MVP)
				<br />
				<strong>Vigentes desde:</strong> [FECHA DE VIGENCIA]
			</p>
			<h2>1. Quién presta el servicio</h2>
			<p>
				Quipu es un servicio prestado por <strong>Edzon Perez [APELLIDOS COMPLETOS]</strong>,
				persona natural:
			</p>
			<ul>
				<li>
					<strong>RUC:</strong> 10748248621
				</li>
				<li>
					<strong>Domicilio:</strong> Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima,
					Lima
				</li>
				<li>
					<strong>Correo de atención y reclamos:</strong> soportequipu@gmail.com
				</li>
				<li>
					<strong>Libro de Reclamaciones virtual:</strong>{" "}
					<a href="/libro-de-reclamaciones">quipu-finance.app/libro-de-reclamaciones</a>
				</li>
			</ul>
			<p>En estos Términos, «nosotros» se refiere al proveedor y «tú» a la persona usuaria.</p>
			<h2>2. Aceptación</h2>
			<ul>
				<li>
					Para usar Quipu, <strong>debes marcar expresamente la casilla de aceptación</strong> de
					estos Términos y Condiciones y de la Política de Privacidad.{" "}
					<strong>No existe aceptación tácita</strong>: navegar por la web o abrir la app sin marcar
					la casilla no equivale a aceptar.
				</li>
				<li>
					Antes de marcar la casilla, tendrás acceso visible a estos Términos y a la Política de
					Privacidad.
				</li>
				<li>
					Guardamos constancia de la versión aceptada y de la fecha de aceptación, y puedes pedirnos
					una copia en cualquier momento.
				</li>
			</ul>
			<h2>3. Quién puede usar Quipu</h2>
			<ul>
				<li>
					Quipu está dirigido únicamente a <strong>personas mayores de 18 años</strong> que residen
					en el <strong>Perú</strong>.
				</li>
				<li>
					Al crear una cuenta declaras que cumples ambos requisitos. Si detectamos que una cuenta
					pertenece a un menor de edad, la cerraremos y eliminaremos sus datos conforme a la
					Política de Privacidad.
				</li>
			</ul>
			<h2>4. Qué es Quipu (y qué no es)</h2>
			<ul>
				<li>
					Quipu es una herramienta digital para{" "}
					<strong>
						organizar tus finanzas personales por sobres (50·30·20: Necesidades, Gustos y Ahorro)
					</strong>{" "}
					en soles: te permite registrar ingresos, gastos y ahorros escribiendo o dictando por voz,
					definir ciclos de pago, metas de ahorro y reglas propias por comercio, y consultar cuánto
					puedes gastar hoy.
				</li>
				<li>
					<strong>
						Quipu no es un banco, ni una entidad financiera, ni un asesor financiero, tributario,
						contable o de inversiones.
					</strong>
					<ul>
						<li>No mueve, recibe ni custodia tu dinero.</li>
						<li>No se conecta a tus cuentas bancarias ni solicita tus claves bancarias.</li>
						<li>No brinda recomendaciones personalizadas de inversión ni asesoría profesional.</li>
					</ul>
				</li>
				<li>
					Todos los cálculos, saldos y resúmenes dependen de la información que tú registras o
					confirmas. Las decisiones sobre tu dinero son únicamente tuyas.
				</li>
			</ul>
			<h2>5. Funciones con inteligencia artificial, voz y avisos del banco</h2>
			<ul>
				<li>
					<strong>Intérprete y consultas con inteligencia artificial:</strong> Quipu usa modelos de
					inteligencia artificial (a través de la API de OpenAI) para interpretar las frases que
					escribes o dictas (por ejemplo, «gasté 15 soles en menú») y responder preguntas sobre tus
					propios movimientos («¿cuánto gasté en taxi este mes?»). La inteligencia artificial puede
					cometer errores de interpretación, redondeo o clasificación;{" "}
					<strong>revisa siempre cada movimiento antes o después de guardarlo</strong> y corrígelo
					si es necesario.
				</li>
				<li>
					<strong>Entrada por voz (móvil, opcional):</strong> Puedes dictar tus movimientos o
					preguntas usando el micrófono de tu dispositivo. El reconocimiento de voz lo realiza el
					sistema de tu teléfono; Quipu recibe únicamente el texto transcrito y{" "}
					<strong>no graba ni almacena archivos de audio</strong>.
				</li>
				<li>
					<strong>Lectura de avisos bancarios (solo Android, opcional, Quipu Plus):</strong> Si
					activas esta función, Quipu lee en tu teléfono únicamente las notificaciones de las apps
					bancarias o billeteras que tú selecciones para proponerte movimientos. Los bancos pueden
					cambiar el formato de sus avisos sin previo aviso y la detección puede fallar u omitir
					operaciones. <strong>Nada se guarda en tu cuenta hasta que tú lo confirmes</strong>, y
					siempre puedes registrar movimientos de forma manual.
				</li>
				<li>
					<strong>Bloqueo con huella o rostro (móvil, opcional):</strong> Puedes activar el bloqueo
					biométrico de tu teléfono para abrir la app. Quipu nunca accede ni guarda tus datos
					biométricos.
				</li>
			</ul>
			<h2>6. Tu cuenta y seguridad</h2>
			<ul>
				<li>
					Inicias sesión con tu correo electrónico mediante un código temporal de 6 dígitos (y, en
					la web, también puedes usar una passkey / WebAuthn). Quipu no usa contraseñas.
				</li>
				<li>
					Eres responsable de mantener seguro el acceso a tu correo electrónico y a tu dispositivo.
				</li>
				<li>
					Si sospechas de un acceso no autorizado a tu cuenta, avísanos de inmediato a{" "}
					<strong>soportequipu@gmail.com</strong>.
				</li>
			</ul>
			<h2>7. Planes y precios</h2>
			<p>
				Quipu ofrece un plan gratuito y una suscripción opcional llamada <strong>Quipu Plus</strong>
				:
			</p>
			<table>
				<thead>
					<tr>
						<th>Plan</th>
						<th>Precio</th>
						<th>Qué incluye</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							<strong>Gratis</strong>
						</td>
						<td>S/ 0</td>
						<td>
							Registro de ingresos, gastos y ahorros por texto o voz, sobres 50·30·20, tu número
							diario, metas de ahorro, hasta <strong>3 preguntas al mes</strong> sobre tus
							movimientos, hasta <strong>2 reglas propias por comercio</strong>, bloqueo con
							huella/rostro y exportación de tus movimientos en CSV.
						</td>
					</tr>
					<tr>
						<td>
							<strong>Quipu Plus (mensual o anual)</strong>
						</td>
						<td>
							<strong>
								[S/ 12.90 al mes o S/ 89.90 al año, IGV incluido — el precio vigente siempre se
								muestra antes de pagar]
							</strong>
						</td>
						<td>
							Todo lo del plan Gratis, más: preguntas ilimitadas sobre tus movimientos, avisos antes
							de quedarte corto, reglas propias ilimitadas por comercio y detección de avisos
							bancarios en Android.
						</td>
					</tr>
				</tbody>
			</table>
			<ul>
				<li>
					Antes de confirmar cualquier pago verás el{" "}
					<strong>
						precio total, la moneda, la frecuencia de cobro, que la suscripción se renueva
						automáticamente
					</strong>{" "}
					y cómo cancelarla.
				</li>
				<li>
					Puedes tener Quipu Plus activo por <strong>un solo canal a la vez</strong>: Google Play
					(en la app Android) o Polar (en la web).
				</li>
				<li>
					<strong>Compras en Android:</strong> Las procesa <strong>Google Play</strong> (gestionadas
					técnicamente mediante RevenueCat). Se aplican además los Términos de Servicio de Google
					Play.
				</li>
				<li>
					<strong>Compras en la web:</strong> Las procesa{" "}
					<strong>Polar Software, Inc. (Polar.sh)</strong> como <strong>Merchant of Record</strong>.
					Polar actúa como vendedor frente a ti para procesar el cobro, emitir el comprobante y
					gestionar los impuestos aplicables, bajo sus términos de comprador
					(https://polar.sh/legal). Nosotros seguimos siendo responsables de prestarte el servicio
					de Quipu.
				</li>
				<li>
					<strong>Si Quipu Plus vence o lo cancelas:</strong> No borramos tus datos. Vuelves al plan
					Gratis y conservas el acceso a tus movimientos, ciclos y metas, sujetos a los límites del
					plan Gratis (3 preguntas al mes, hasta 2 reglas y sin detección automática de avisos
					bancarios).
				</li>
				<li>
					<strong>Tus derechos de datos no dependen de Plus:</strong> La exportación en CSV y el
					ejercicio de tus derechos ARCO (acceso, portabilidad, eliminación, etc.) son siempre
					gratuitos en cualquier plan.
				</li>
			</ul>
			<h2>7-bis. Prueba gratis de Quipu Plus (cuando esté disponible)</h2>
			<ul>
				<li>
					Podemos ofrecer promociones o invitaciones de prueba gratis de Quipu Plus (por ejemplo, 14
					días por invitación), limitadas a una vez por persona. En la web la gestiona Polar y en
					Android la gestiona Google Play.
				</li>
				<li>
					Antes de activar una prueba verás{" "}
					<strong>
						cuántos días dura, la fecha exacta en que iniciará el cobro, el precio aplicable y cómo
						cancelar
					</strong>
					.
				</li>
				<li>
					<strong>Si no cancelas antes de que termine la prueba, se cobrará automáticamente</strong>{" "}
					el plan que seleccionaste y la suscripción se renovará conforme a la sección 8.
				</li>
				<li>
					Puedes cancelar la prueba en cualquier momento y sin costo desde el mismo canal donde la
					activaste (Google Play o el portal de Polar).
				</li>
			</ul>
			<h2>8. Renovación automática, cancelación y reembolsos</h2>
			<ul>
				<li>
					<strong>Renovación automática:</strong> Tu suscripción a Quipu Plus se renueva
					automáticamente al final de cada periodo mensual o anual{" "}
					<strong>porque así lo autorizas al contratar</strong>.
					<ul>
						<li>
							Si decidimos subir el precio de una suscripción vigente, te avisaremos con al menos{" "}
							<strong>30 días de anticipación</strong> y{" "}
							<strong>el nuevo precio no se aplicará sin tu aceptación expresa</strong>. Si no
							aceptas, la suscripción no se renovará con el precio nuevo.
						</li>
					</ul>
				</li>
				<li>
					<strong>Cancelación en cualquier momento y sin penalidad:</strong> Puedes cancelar por el
					mismo canal donde contrataste:
					<ul>
						<li>
							<strong>Google Play (Android):</strong> desde la app en{" "}
							<em>
								Ajustes {">"} Quipu Plus {">"} Administrar en Google Play
							</em>
							, o directamente en{" "}
							<em>
								Google Play {">"} Pagos y suscripciones {">"} Suscripciones
							</em>
							.
						</li>
						<li>
							<strong>Web (Polar):</strong> desde el enlace de gestión en{" "}
							<em>Ajustes {">"} Quipu Plus</em> o el correo de confirmación de tu compra.
						</li>
						<li>
							Al cancelar, mantienes acceso a Quipu Plus hasta el final del periodo ya pagado y no
							se realizarán cobros futuros.
						</li>
					</ul>
				</li>
				<li>
					<strong>Eliminación de cuenta con suscripción activa:</strong> Si contrataste en la web
					(Polar), al eliminar tu cuenta cancelamos tu perfil de cliente en Polar automáticamente
					antes de borrar tus datos. Si contrataste en <strong>Google Play</strong>, Quipu no puede
					cancelar la suscripción por ti: <strong>debes cancelarla primero en Google Play</strong>{" "}
					para evitar renovaciones futuras.
				</li>
				<li>
					<strong>Reembolsos:</strong> Las solicitudes de reembolso se tramitan según el canal de
					compra (Google Play o Polar), sin perjuicio de los derechos que te reconoce el Código de
					Protección y Defensa del Consumidor del Perú (Ley N.º 29571).
				</li>
			</ul>
			<h2>9. Uso aceptable</h2>
			<p>Al usar Quipu te comprometes a no:</p>
			<ul>
				<li>usar el servicio para fines ilícitos o fraudulentos;</li>
				<li>
					intentar vulnerar la seguridad, el código o los límites de uso (rate limits) del servicio;
				</li>
				<li>automatizar accesos o consultas de forma abusiva;</li>
				<li>copiar, revender o redistribuir el servicio sin autorización.</li>
			</ul>
			<h2>10. Suspensión o cierre de cuentas por nuestra parte</h2>
			<ul>
				<li>
					Podemos suspender o cerrar una cuenta únicamente ante un{" "}
					<strong>incumplimiento grave</strong> de estos Términos (por ejemplo, fraude o ataque
					técnico al servicio) o por mandato legal o judicial.
				</li>
				<li>
					<strong>Te avisaremos previamente por correo explicando el motivo</strong>, salvo que una
					urgencia de seguridad o la ley lo impidan, para que puedas responder.
				</li>
				<li>
					Si cerramos tu cuenta sin incumplimiento de tu parte, o si decidimos descontinuar Quipu,
					te avisaremos con al menos <strong>30 días de anticipación</strong>, podrás exportar tus
					datos y te devolveremos la parte proporcional no utilizada de cualquier periodo ya pagado.
				</li>
			</ul>
			<h2>11. Responsabilidad</h2>
			<ul>
				<li>
					Prestamos Quipu con diligencia y respondemos conforme a la ley peruana.{" "}
					<strong>
						Nada en estos Términos excluye ni limita nuestra responsabilidad por dolo o culpa
					</strong>
					, ni traslada al usuario responsabilidad por hechos u omisiones nuestros.
				</li>
				<li>
					No respondemos por hechos ajenos a nuestro control, tales como:
					<ul>
						<li>cambios en el formato de notificaciones de tus bancos;</li>
						<li>
							interrupciones de Google Play, Polar, tu proveedor de internet o tu dispositivo;
						</li>
						<li>
							errores en los montos o datos que tú registres o confirmes, ni decisiones financieras
							que tomes con base en ellos.
						</li>
					</ul>
				</li>
				<li>
					El servicio puede presentar interrupciones temporales por mantenimiento o fallas técnicas;
					haremos lo razonable para avisarte y restablecerlo cuanto antes.
				</li>
			</ul>
			<h2>12. Reclamos y Libro de Reclamaciones</h2>
			<ul>
				<li>
					Puedes presentar un <strong>reclamo o queja</strong> en nuestro{" "}
					<strong>Libro de Reclamaciones virtual</strong>:{" "}
					<a href="/libro-de-reclamaciones">quipu-finance.app/libro-de-reclamaciones</a>. El enlace
					está disponible de forma permanente en la web y en la app, y recibirás una copia de tu
					hoja de reclamación por correo electrónico.
				</li>
				<li>
					<strong>
						Responderemos por escrito en un plazo máximo de 15 días hábiles improrrogables
					</strong>
					, conforme a la Ley N.º 29571 y sus modificatorias.
				</li>
				<li>
					También puedes escribirnos a <strong>soportequipu@gmail.com</strong> para consultas o
					soporte.
				</li>
				<li>
					Presentar un reclamo en nuestro Libro no te impide acudir al <strong>Indecopi</strong>{" "}
					(https://www.indecopi.gob.pe) ni a otras vías legales.
				</li>
			</ul>
			<h2>13. Propiedad intelectual</h2>
			<ul>
				<li>
					El software, la marca Quipu, el diseño y los contenidos propios del servicio pertenecen a
					Edzon Perez [APELLIDOS COMPLETOS] o se usan bajo licencia. Te otorgamos una licencia
					personal, no exclusiva, revocable e intransferible para usar Quipu mientras mantengas una
					cuenta activa.
				</li>
				<li>
					Los datos financieros y registros que ingresas son tuyos. Los tratamos únicamente según
					nuestra Política de Privacidad.
				</li>
			</ul>
			<h2>14. Cambios en estos Términos</h2>
			<ul>
				<li>
					Si modificamos estos Términos,{" "}
					<strong>
						te avisaremos por correo y dentro de la app con al menos 30 días de anticipación
					</strong>
					, indicando qué cambia y desde cuándo rige.
				</li>
				<li>
					Los cambios sustanciales que afecten tus derechos u obligaciones{" "}
					<strong>requieren tu aceptación expresa</strong>; seguir usando la app no se considera
					aceptación tácita.
				</li>
				<li>
					Si no estás de acuerdo con los cambios, puedes cancelar tu suscripción y eliminar tu
					cuenta sin penalidad. Si tienes un periodo pagado por adelantado, te devolveremos la parte
					no usada.
				</li>
			</ul>
			<h2>15. Ley aplicable y jurisdicción</h2>
			<ul>
				<li>
					Estos Términos se rigen por las leyes de la <strong>República del Perú</strong>, en
					especial el Código de Protección y Defensa del Consumidor (Ley N.º 29571) y la Ley de
					Protección de Datos Personales (Ley N.º 29733) y su Reglamento.
				</li>
				<li>
					Puedes acudir al Indecopi o a los tribunales competentes según ley, sin que estos Términos
					limiten ese derecho.
				</li>
			</ul>
			<h2>16. Contacto</h2>
			<p>
				<strong>Edzon Perez [APELLIDOS COMPLETOS]</strong>
				<br />
				RUC: 10748248621
				<br />
				Domicilio: Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima, Lima
				<br />
				Correo: soportequipu@gmail.com
				<br />
				Libro de Reclamaciones:{" "}
				<a href="/libro-de-reclamaciones">quipu-finance.app/libro-de-reclamaciones</a>
			</p>
		</>
	);
}
