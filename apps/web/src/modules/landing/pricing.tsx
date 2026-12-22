import { PLUS_PRICE } from "@quipu/backend/shared/legal";
import { Check, d } from "./ui";

const FREE = [
	"Anota por voz o escribiendo",
	"Sobres y tu número del día",
	"Metas de ahorro",
	"3 preguntas al mes a tu plata",
	"2 reglas por comercio",
	"Bloqueo con huella o rostro",
	"Exporta tus movimientos en CSV",
];
const PLUS = [
	"Todo lo de Gratis",
	"Pregúntale a tu plata sin límite",
	"Avisos antes de quedarte corto",
	"Todas las reglas por comercio que quieras",
	"Anota los avisos de Yape y Plin (Android)",
	"Nuestro espacio, para los dos (próximamente)",
];

function Features({ items }: { items: string[] }) {
	return (
		<ul>
			{items.map((item) => (
				<li key={item}>
					<Check />
					{item}
				</li>
			))}
		</ul>
	);
}

export function Pricing() {
	return (
		<section className="sec pricing" id="precios">
			<div className="wrap">
				<h2 className="reveal" style={d(".06s")}>
					Empieza gratis.
					<br />
					<span className="alt">Crece si lo necesitas.</span>
				</h2>
				<p className="sub reveal" style={d(".12s")}>
					Lo básico para ordenar tu mes no te cuesta nada.
				</p>
				<div className="plans">
					<article className="plan reveal">
						<h3>Gratis</h3>
						<p className="for">Para empezar con las cosas claras.</p>
						<div className="price num">
							<b>S/ 0</b>
							<span>sin límite de tiempo</span>
						</div>
						<div className="price-alt">Lo esencial, todos los días.</div>
						<Features items={FREE} />
						<a className="btn btn-ghost" href="/sign-in">
							Empezar gratis
						</a>
						<p className="small">Sin tarjeta.</p>
					</article>
					<article className="plan plus reveal" style={d(".1s")}>
						<span className="tag">El plan anual te sale mejor</span>
						<h3>Quipu Plus</h3>
						<p className="for">Más control, el mismo esfuerzo.</p>
						<div className="price num">
							<b>{PLUS_PRICE.year}</b>
							<span>al año</span>
						</div>
						<div className="price-alt num">o {PLUS_PRICE.month} al mes</div>
						<Features items={PLUS} />
						<a className="btn btn-primary" href="/sign-in">
							Probar Quipu Plus
						</a>
						<p className="small">14 días gratis.</p>
					</article>
				</div>
			</div>
		</section>
	);
}
