import { PLUS_PRICE } from "@quipu/backend/shared/legal";
import { useState } from "react";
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
	"Anota los avisos de Yape y Plin",
	"Nuestro espacio, para los dos (próximamente)",
];

const soles = (price: string) => Number(price.replace("S/ ", ""));
const YEAR = soles(PLUS_PRICE.year);
const YEAR_PER_MONTH = `S/ ${(YEAR / 12).toFixed(2)}`;
// Against twelve monthly payments, rounded down so it never promises more than it saves.
const YEAR_SAVING = Math.floor((1 - YEAR / (soles(PLUS_PRICE.month) * 12)) * 100);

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
	const [yearly, setYearly] = useState(true);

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
						<p className="small">Sin tarjeta.</p>
					</article>
					<article className="plan plus reveal" style={d(".1s")}>
						<h3>Quipu Plus</h3>
						<p className="for">Más control, el mismo esfuerzo.</p>
						<div className="cycle" role="group" aria-label="Precio de Quipu Plus">
							<button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
								Mensual
							</button>
							<button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
								Anual <em>· Ahorra {YEAR_SAVING}%</em>
							</button>
						</div>
						<div className="price num">
							<b>{yearly ? PLUS_PRICE.year : PLUS_PRICE.month}</b>
							<span>{yearly ? "al año" : "al mes"}</span>
						</div>
						<div className="price-alt num">
							{yearly ? `${YEAR_PER_MONTH} al mes` : "El plan anual te sale mejor"}
						</div>
						<Features items={PLUS} />
						<p className="small">14 días gratis. Se activa en la app, con Google Play.</p>
					</article>
				</div>
			</div>
		</section>
	);
}
