import { Fragment, useEffect, useRef, useState } from "react";

// Each part keeps its color class: n Necesidades, g Gustos, a Ahorro, c clay.
const PARTS = [
	[
		"",
		"En los Andes, las cuentas se llevaban con nudos. Cada cuerda tenía un destino y cada nudo una cantidad. Quipu hace lo mismo con tu sueldo:",
	],
	["n", "necesidades,"],
	["g", "gustos"],
	["", "y"],
	["a", "ahorro."],
	["c", "Y un número claro cada mañana."],
];
const WORDS = PARTS.flatMap(([color, text]) => text.split(" ").map((word) => ({ color, word })));

export function Manifesto() {
	const ref = useRef<HTMLParagraphElement>(null);
	const [lit, setLit] = useState(0);

	// Words light up as the paragraph scrolls through the screen.
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
		const update = () => {
			const r = el.getBoundingClientRect();
			const vh = innerHeight;
			const p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
			setLit(Math.round(p * WORDS.length));
		};
		update();
		if (reduce) return;
		addEventListener("scroll", update, { passive: true });
		return () => removeEventListener("scroll", update);
	}, []);

	return (
		<section className="manifesto" aria-label="Por qué se llama Quipu">
			<div className="wrap">
				<p ref={ref}>
					{WORDS.map(({ color, word }, i) => (
						<Fragment key={i}>
							{i > 0 && " "}
							<span className={`w${color ? ` ${color}` : ""}${i < lit ? " lit" : ""}`}>{word}</span>
						</Fragment>
					))}
				</p>
				<p className="sig reveal">
					No se trata de dejar de gastar. Se trata de saber con cuánto cuentas.
				</p>
			</div>
		</section>
	);
}
