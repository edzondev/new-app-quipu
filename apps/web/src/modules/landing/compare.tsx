import { Check, d } from "./ui";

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
				<p className="ask reveal">¿Cuánto puedo gastar hoy?</p>
				{/* The drawings meet at y = 75 and each column is as wide as its drawing, so on a computer
				    the three read as one cord: loose, tangled, tied. */}
				<div className="ways">
					<div className="way reveal">
						<svg viewBox="0 0 310 150" fill="none" aria-hidden="true">
							<path
								d="M5 48C66 30 84 128 150 122S232 75 310 75"
								stroke="var(--cord)"
								strokeWidth="7"
								strokeLinecap="round"
								opacity=".32"
							/>
						</svg>
						<h3>No llevar nada</h3>
						<p>No lo sabes.</p>
					</div>
					<div className="way reveal" style={d(".1s")}>
						<svg viewBox="0 0 387 150" fill="none" aria-hidden="true">
							<linearGradient id="cmp-tangle" gradientUnits="userSpaceOnUse" x2="387">
								<stop offset="0" stopColor="var(--cord)" stopOpacity=".32" />
								<stop offset=".3" stopColor="var(--cord)" stopOpacity=".62" />
								<stop offset="1" stopColor="var(--cord)" />
							</linearGradient>
							<path
								d="M0 75C52 75 74 22 126 24C188 27 184 126 132 126C84 126 92 40 164 38C240 36 252 132 198 132C150 132 160 58 222 52C286 46 290 118 248 116C214 114 226 75 300 75H387"
								stroke="url(#cmp-tangle)"
								strokeWidth="7"
							/>
						</svg>
						<h3>Excel</h3>
						<p>Haciendo cuentas.</p>
						<span className="fx num">
							<i>fx</i>=(1800-1240)/16
						</span>
					</div>
					<div className="way way-quipu reveal" style={d(".2s")}>
						<svg viewBox="0 0 463 150" fill="none" aria-hidden="true">
							<linearGradient id="cmp-tied" gradientUnits="userSpaceOnUse" x2="120">
								<stop offset="0" stopColor="var(--cord)" />
								<stop offset="1" stopColor="var(--clay)" />
							</linearGradient>
							<path d="M-2 75H452" stroke="url(#cmp-tied)" strokeWidth="7" />
							{/* Three knots, then five: S/ 35, read as in the khipu of the hero. */}
							{[140, 162, 184, 288, 310, 332, 354, 376].map((x) => (
								<ellipse key={x} cx={x} cy="75" rx="9" ry="15" fill="var(--clay)" />
							))}
						</svg>
						<h3>Quipu</h3>
						<p className="answer num">
							<small>S/</small>35
						</p>
						<p>Listo cada mañana.</p>
					</div>
				</div>
				<div className="also reveal">
					<h3>También con Quipu</h3>
					<ul>
						<li>
							<Check />
							<span>Anotas hablando, sin llenar formularios</span>
						</li>
						<li>
							<Check />
							<span>Le preguntas cuánto gastaste en algo</span>
						</li>
						<li>
							<Check />
							<span>
								Te avisa antes de quedarte corto <em>Con Plus</em>
							</span>
						</li>
						<li>
							<i className="later" />
							<span>
								Para parejas, cada uno con lo suyo <em>Próximamente, con Plus</em>
							</span>
						</li>
					</ul>
				</div>
				<p className="cmp-note reveal">
					Excel: versión web gratuita, con lo que armes tú. Los avisos de Quipu se ven dentro de la
					app.
				</p>
			</div>
		</section>
	);
}
