import { CountUp } from "./count-up";
import { d } from "./ui";

export function Couples() {
	return (
		<section className="sec couples" id="parejas">
			<div className="wrap">
				<div>
					<h2 className="reveal" style={d(".06s")}>
						Lo tuyo. Lo mío.
						<br />
						<span className="alt">Lo nuestro.</span>
					</h2>
					<p className="sub reveal" style={d(".12s")}>
						Cada uno lleva lo suyo y los dos ven el mismo mes. Un espacio para los gastos de casa,
						sin mezclarlo todo.
					</p>
					<p className="fine reveal" style={d(".16s")}>
						Tus sobres personales son privados. Aquí solo se ve lo que aportan y lo que gastan
						juntos.
					</p>
					<div className="pill reveal" style={d(".2s")}>
						<a className="btn btn-ghost" href="#precios">
							Conocer Quipu Plus
						</a>
						<small>
							<span className="soon">Próximamente</span> Llega con Quipu Plus
						</small>
					</div>
				</div>
				<div className="space reveal" style={d(".1s")}>
					<span className="preview">Vista previa</span>
					<div className="tabs">
						<span>Personal</span>
						<span className="on">Nuestro espacio</span>
					</div>
					<div className="who">
						<div className="av">
							<i style={{ background: "var(--needs)" }}>E</i>
							<i style={{ background: "var(--wants)" }}>A</i>
						</div>
						<div>
							<b>Nuestro espacio</b>
							<em>Con Ana · quedan 16 días</em>
						</div>
					</div>
					<div
						className="lbl"
						style={{
							fontSize: 11,
							color: "var(--mut)",
							letterSpacing: ".06em",
							textTransform: "uppercase",
							marginTop: 18,
						}}
					>
						Pueden gastar hoy juntos
					</div>
					<div className="today num" style={{ marginTop: 6 }}>
						<small>S/</small>
						<CountUp to={42.33} split />
					</div>
					<div style={{ marginTop: 18 }}>
						<div className="mv">
							<span>
								<b>Mercado</b>
								<em>
									<i style={{ background: "var(--needs)" }} />
									Necesidades · Anotó Ana
								</em>
							</span>
							<span className="num">− S/ 45.00</span>
						</div>
						<div className="mv">
							<span>
								<b>Cine</b>
								<em>
									<i style={{ background: "var(--wants)" }} />
									Gustos · Anotaste tú
								</em>
							</span>
							<span className="num">− S/ 30.00</span>
						</div>
					</div>
					<p className="priv">Lo personal se queda contigo. Aquí, solo lo que comparten.</p>
				</div>
			</div>
		</section>
	);
}
