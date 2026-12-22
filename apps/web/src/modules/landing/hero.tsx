import { Khipu } from "./khipu";
import { Arrow, Check, d } from "./ui";

const CHECKS = ["En soles", "Sin conectar tu banco", "Lo básico, gratis"];

export function Hero() {
	return (
		<section className="hero">
			<div className="wrap">
				<div className="hero-copy">
					<p className="badge in" style={d(".16s")}>
						<b>Pronto</b> en Google Play
					</p>
					<h1>
						<span className="line">
							<span style={d(".28s")}>Sabe cuánto puedes</span>
						</span>
						<span className="line">
							<span style={d(".42s")}>
								gastar <span className="hl">hoy.</span>
							</span>
						</span>
					</h1>
					<p className="lede in" style={d(".62s")}>
						Anotas lo que entra y lo que sale. Quipu lo reparte en sobres y te dice tu número de
						cada día, hasta el próximo pago.
					</p>
					<div className="ctas in" style={d(".72s")}>
						<a className="btn btn-primary" href="#como-funciona">
							Ver cómo funciona <Arrow />
						</a>
						<a className="btn btn-ghost" href="#precios">
							Ver precios
						</a>
					</div>
					<div className="checks in" style={d(".82s")}>
						{CHECKS.map((text) => (
							<span key={text}>
								<Check />
								{text}
							</span>
						))}
					</div>
				</div>
				<Khipu />
			</div>
		</section>
	);
}
