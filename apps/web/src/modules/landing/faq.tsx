import { d } from "./ui";

const FAQ = [
	[
		"¿Tengo que conectar mi banco?",
		"No. Tú anotas tus ingresos y gastos, hablando o escribiendo. Quipu nunca entra a tu cuenta bancaria. Con Plus, la app puede leer el aviso cuando te yapean o te plinean y proponerte el ingreso.",
	],
	[
		"¿Está en soles?",
		"Sí. Tus movimientos, sobres y metas se llevan en soles (S/). Pensado para tu día a día en Perú.",
	],
	[
		"¿Quipu ya descuenta mi alquiler?",
		"Todavía no lo hace solo. Anótalo apenas cobres y tu número de cada día ya lo tendrá en cuenta.",
	],
	[
		"¿Qué pasa si se acaba mi Plus?",
		"Tus datos se quedan. Puedes seguir usando las funciones del plan Gratis.",
	],
	[
		"¿Funciona en mi celular?",
		"Quipu es una app para Android. Pronto podrás descargarla en Google Play. Por ahora no hay versión para iPhone.",
	],
	[
		"¿Puedo usar Quipu en la web?",
		"Si ya tienes cuenta, entra con tu correo: verás tu número del día, tus movimientos y tus metas. Anotar hablando, preguntarle a tu plata, las reglas y Plus están en la app.",
	],
	[
		"¿Necesito saber de finanzas?",
		"No. Empieza con lo que tienes hoy y anota tus movimientos. Quipu separa tu dinero en sobres y te muestra cuánto puedes gastar cada día.",
	],
];

export function Faq() {
	return (
		<section className="sec faq" id="preguntas">
			<div className="wrap">
				<div>
					<h2 className="reveal" style={d(".06s")}>
						Por si te
						<br />
						<span className="alt">lo preguntabas.</span>
					</h2>
					<p className="sub reveal" style={d(".12s")}>
						Tu dinero es algo personal. Está bien querer saber más.
					</p>
				</div>
				<div className="reveal" style={d(".1s")}>
					{FAQ.map(([question, answer], i) => (
						// `name` makes one answer open at a time; the first one starts open.
						<details key={question} className="qa" name="faq" open={i === 0}>
							<summary>
								{question}
								<span className="pm" aria-hidden="true" />
							</summary>
							<p>{answer}</p>
						</details>
					))}
				</div>
			</div>
		</section>
	);
}
