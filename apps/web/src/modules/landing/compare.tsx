import { Check, d } from "./ui";

const ROWS = [
	["Te dice cuánto puedes gastar hoy", "Sí", "Haciendo cuentas", "No"],
	["Anotas hablando, sin llenar formularios", "Sí", "No", "No"],
	["Le preguntas cuánto gastaste en algo", "Sí", "Con fórmulas", "No"],
	["Te avisa antes de quedarte corto", "Con Plus", "No", "No"],
	["Para parejas, cada uno con lo suyo", "Próximamente, con Plus", "Complicado", "No"],
	["Precio", "Gratis lo básico", "Gratis", "Gratis"],
];

export function Compare() {
	return (
		<section className="sec compare" aria-labelledby="cmp-t">
			<div className="wrap">
				<h2 id="cmp-t" className="reveal" style={d(".06s")}>
					Por qué Quipu.
				</h2>
				<p className="sub reveal" style={d(".12s")}>
					Excel sirve. Quipu te deja el número listo para el día a día.
				</p>
				<div
					className="cmp reveal"
					role="table"
					aria-label="Comparación entre Quipu, Excel y no llevar registro"
				>
					<div className="cmp-row head" role="row">
						<div role="columnheader">En el día a día</div>
						<div className="q" role="columnheader">
							Quipu
						</div>
						<div role="columnheader">Excel</div>
						<div role="columnheader">No llevar nada</div>
					</div>
					{ROWS.map(([feature, quipu, excel, nothing]) => (
						<div key={feature} className="cmp-row" role="row">
							<div role="rowheader">{feature}</div>
							<div className="q" role="cell">
								{/^(Sí|Con Plus)/.test(quipu) ? (
									<span className="yes">
										<Check />
										{quipu}
									</span>
								) : (
									quipu
								)}
							</div>
							<div role="cell">{excel}</div>
							<div role="cell">{nothing}</div>
						</div>
					))}
				</div>
				<p className="cmp-note reveal">
					Excel: versión web gratuita, con lo que armes tú. Los avisos de Quipu se ven dentro de la
					app.
				</p>
			</div>
		</section>
	);
}
