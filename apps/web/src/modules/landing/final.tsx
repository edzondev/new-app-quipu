import { useEffect, useRef, useState } from "react";
import { Arrow, d } from "./ui";

const CORDS = [
	["var(--needs)", "M-40 60 C260 80 360 210 700 190 S1120 70 1440 130"],
	["var(--wants)", "M-40 120 C280 140 400 250 720 220 S1140 120 1440 180"],
	["var(--savings)", "M-40 180 C300 200 440 280 740 250 S1160 170 1440 230"],
];

export function Final() {
	const ref = useRef<SVGSVGElement>(null);
	const [drawn, setDrawn] = useState(false);

	// The three cords draw across once the band is on screen.
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const io = new IntersectionObserver(
			([entry]) => {
				if (!entry?.isIntersecting) return;
				setDrawn(true);
				io.disconnect();
			},
			{ threshold: 0.3 },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	return (
		<section className="final">
			<div className="wrap">
				<h2 className="reveal">
					Empieza tu mes con
					<br />
					<span className="alt">un número claro.</span>
				</h2>
				<p className="sub reveal" style={d(".08s")}>
					Sin tarjeta. Sin hojas de cálculo. A tu ritmo.
				</p>
				<div className="ctas reveal" style={d(".14s")}>
					<a className="btn btn-primary" href="/sign-in">
						Empezar gratis <Arrow />
					</a>
				</div>
			</div>
			<svg
				ref={ref}
				className="final-cords"
				viewBox="0 0 1400 260"
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				{CORDS.map(([color, path], i) => (
					<path
						key={color}
						d={path}
						fill="none"
						stroke={color}
						strokeWidth="16"
						strokeLinecap="round"
						pathLength={1}
						style={{
							strokeDasharray: 1,
							strokeDashoffset: drawn ? 0 : 1,
							transition: `stroke-dashoffset 1.8s cubic-bezier(.23,1,.32,1) ${i * 0.12}s`,
						}}
					/>
				))}
			</svg>
		</section>
	);
}
