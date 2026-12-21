import { Fragment, useEffect, useRef } from "react";
import { d } from "./ui";

const W = 600;
const H = 720;
const TOP = 70;
const LS = 0.86;
const SEG = 22;

// a value like 530 -> knots: 5 at hundreds, 3 at tens, 0 at units
const knotsOf = (value: number) => {
	const digits = [Math.floor(value / 100) % 10, Math.floor(value / 10) % 10, value % 10];
	const zones = [0.24, 0.5, 0.74];
	return digits.flatMap((n, z) =>
		Array.from({ length: n }, (_, k) => zones[z] + (k - (n - 1) / 2) * 0.026),
	);
};

const CORDS = [
	{ x: 120, len: 470, w: 1.6, color: "var(--thin)", phase: 2.1 },
	{ x: 190, len: 560, w: 9, color: "var(--needs)", phase: 0, label: "Necesidades", value: 530 },
	{ x: 262, len: 420, w: 1.6, color: "var(--thin)", phase: 1.3 },
	{ x: 330, len: 600, w: 9, color: "var(--wants)", phase: 1.1, label: "Gustos", value: 292 },
	{ x: 400, len: 450, w: 1.6, color: "var(--thin)", phase: 0.4 },
	{ x: 470, len: 540, w: 9, color: "var(--savings)", phase: 2.4, label: "Ahorro", value: 266 },
	{ x: 535, len: 380, w: 1.6, color: "var(--thin)", phase: 3.1 },
].map((c) => ({ ...c, knots: c.value == null ? [] : knotsOf(c.value) }));

type Point = { x: number; y: number };

const smooth = (pts: Point[]) => {
	let path = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
	for (let i = 1; i < pts.length - 1; i++) {
		const mx = (pts[i].x + pts[i + 1].x) / 2;
		const my = (pts[i].y + pts[i + 1].y) / 2;
		path += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
	}
	const l = pts[pts.length - 1];
	return path + ` L${l.x.toFixed(1)} ${l.y.toFixed(1)}`;
};

const at = (pts: Point[], t: number) => {
	const f = t * SEG;
	const i = Math.min(SEG - 1, Math.floor(f));
	const r = f - i;
	const a = pts[i];
	const b = pts[i + 1];
	return {
		x: a.x + (b.x - a.x) * r,
		y: a.y + (b.y - a.y) * r,
		ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
	};
};

const easeOut = (k: number) => 1 - Math.pow(1 - k, 4);

/**
 * Moves the cords every frame. It writes the path attributes directly: going through React state
 * would re-render the whole drawing 60 times a second.
 */
function animate(box: HTMLDivElement, svg: SVGSVGElement) {
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const primary = svg.querySelector<SVGPathElement>("[data-primary]");
	const primaryDash = svg.querySelector<SVGPathElement>("[data-primary-dash]");
	const cords = CORDS.map((c, i) => ({
		...c,
		el: svg.querySelector<SVGPathElement>(`[data-cord="${i}"]`),
		ply: svg.querySelector<SVGPathElement>(`[data-ply="${i}"]`),
		knotEls: Array.from(svg.querySelectorAll<SVGGElement>(`[data-knot="${i}"]`)),
		labelEl: svg.querySelector<SVGGElement>(`[data-label="${i}"]`),
		pts: Array.from({ length: SEG + 1 }, (_, s) => ({
			x: c.x,
			y: TOP + (c.len * LS * s) / SEG,
			vx: 0,
		})),
	}));

	// pointer (spring-smoothed, like a hand brushing the cords)
	const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
	const onMove = (e: PointerEvent) => {
		if (e.pointerType !== "mouse") return;
		const r = svg.getBoundingClientRect();
		const x = (e.clientX - r.left) * (W / r.width);
		const y = (e.clientY - r.top) * (H / r.height);
		if (!ptr.ton) {
			ptr.x = x;
			ptr.y = y;
		}
		ptr.tx = x;
		ptr.ty = y;
		ptr.ton = 1;
	};
	const onLeave = () => {
		ptr.ton = 0;
	};
	box.addEventListener("pointermove", onMove);
	box.addEventListener("pointerleave", onLeave);

	let start: number | null = null;
	let visible = true;
	let raf = 0;

	function frame(now: number) {
		if (start == null) start = now;
		const t = (now - start) / 1000;
		const intro = reduce ? 1 : easeOut(Math.min(1, Math.max(0, (t - 0.35) / 1.5)));
		// spring the pointer toward its target
		ptr.x += (ptr.tx - ptr.x) * 0.07;
		ptr.y += (ptr.ty - ptr.y) * 0.07;
		ptr.on += (ptr.ton - ptr.on) * 0.04;

		// primary cord sags slightly
		const sag = 10 + Math.sin(t * 0.8) * 2;
		const pPts = Array.from({ length: 21 }, (_, i) => ({
			x: 40 + (520 * i) / 20,
			y: TOP - 4 + Math.sin((Math.PI * i) / 20) * sag,
		}));
		const pd = smooth(pPts);
		primary?.setAttribute("d", pd);
		primaryDash?.setAttribute("d", pd);
		const pDraw = reduce ? 1 : easeOut(Math.min(1, t / 0.9));
		if (primary) {
			primary.style.strokeDasharray = "600";
			primary.style.strokeDashoffset = String(600 * (1 - pDraw));
		}

		for (const c of cords) {
			const top = TOP - 4 + Math.sin((Math.PI * (c.x - 40)) / 520) * sag;
			const L = c.len * LS * intro;
			c.pts.forEach((p, i) => {
				const s = i / SEG;
				const y = top + L * s;
				const sway = reduce
					? 0
					: Math.sin(t * 0.7 + c.phase + s * 2.2) * 9 * Math.pow(s, 1.4) +
						Math.sin(t * 1.3 + c.phase * 2) * 2 * s;
				// pointer push
				let push = 0;
				const dx = p.x - ptr.x;
				const dist = Math.hypot(dx, y - ptr.y);
				if (dist < 170) {
					const f = 1 - dist / 170;
					push = Math.tanh(dx / 40) * f * f * (3 - 2 * f) * 22 * Math.min(1, s * 2) * ptr.on;
				}
				// spring per point
				p.vx = (p.vx + (c.x + sway + push - p.x) * 0.045) * 0.86;
				p.x = i === 0 ? c.x : p.x + p.vx;
				p.y = y;
			});
			const path = smooth(c.pts);
			c.el?.setAttribute("d", path);
			c.ply?.setAttribute("d", path);
			c.knots.forEach((kt, k) => {
				const el = c.knotEls[k];
				if (!el) return;
				const pos = at(c.pts, kt);
				const appear = reduce ? 1 : Math.min(1, Math.max(0, (intro - kt) * 6));
				const sc = 0.55 + 0.45 * easeOut(appear);
				el.setAttribute(
					"transform",
					`translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) rotate(${(pos.ang - 90).toFixed(1)}) scale(${sc.toFixed(3)})`,
				);
				el.setAttribute("opacity", appear.toFixed(2));
			});
			if (c.labelEl) {
				const end = c.pts[SEG];
				c.labelEl.setAttribute(
					"transform",
					`translate(${end.x.toFixed(1)} ${(end.y + 30).toFixed(1)})`,
				);
				c.labelEl.setAttribute("opacity", Math.max(0, (intro - 0.85) * 6.6).toFixed(2));
			}
		}
		if (visible && !(reduce && t > 0.1)) raf = requestAnimationFrame(frame);
	}

	const io = new IntersectionObserver(([entry]) => {
		visible = entry?.isIntersecting ?? false;
		cancelAnimationFrame(raf);
		if (visible) raf = requestAnimationFrame(frame);
	});
	io.observe(svg);

	return () => {
		io.disconnect();
		cancelAnimationFrame(raf);
		box.removeEventListener("pointermove", onMove);
		box.removeEventListener("pointerleave", onLeave);
	};
}

export function Khipu() {
	const boxRef = useRef<HTMLDivElement>(null);
	const svgRef = useRef<SVGSVGElement>(null);

	useEffect(() => {
		if (!boxRef.current || !svgRef.current) return;
		return animate(boxRef.current, svgRef.current);
	}, []);

	return (
		<div
			ref={boxRef}
			className="khipu-box"
			aria-label="Un khipu con tres cuerdas: Necesidades, S/ 530; Gustos, S/ 292; Ahorro, S/ 266. Cada grupo de nudos marca centenas, decenas y unidades."
			role="img"
		>
			<svg ref={svgRef} id="khipu" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
				<defs>
					<radialGradient id="kn" cx="35%" cy="30%" r="75%">
						<stop offset="0" stopColor="#fff" stopOpacity=".55" />
						<stop offset=".5" stopColor="#fff" stopOpacity="0" />
						<stop offset="1" stopColor="#000" stopOpacity=".35" />
					</radialGradient>
					<linearGradient id="fadeBottom" x1="0" y1="0" x2="0" y2="1">
						<stop offset=".7" stopColor="#fff" />
						<stop offset="1" stopColor="#fff" stopOpacity="0" />
					</linearGradient>
					<mask id="km">
						<rect x="-200" y="-200" width="1000" height="1200" fill="url(#fadeBottom)" />
					</mask>
				</defs>
				<g mask="url(#km)">
					{CORDS.map((c, i) => (
						<Fragment key={c.x}>
							<path
								data-cord={i}
								fill="none"
								stroke={c.color}
								strokeWidth={c.w}
								strokeLinecap="round"
							/>
							{c.value != null && (
								<path
									data-ply={i}
									fill="none"
									stroke="var(--bg)"
									strokeWidth="1.4"
									strokeDasharray="1.5 6"
									opacity=".35"
								/>
							)}
							{c.knots.map((t) => (
								<g key={t} data-knot={i} opacity="0">
									<ellipse rx="8.5" ry="6.2" fill={c.color} />
									<ellipse rx="8.5" ry="6.2" fill="url(#kn)" />
								</g>
							))}
						</Fragment>
					))}
				</g>
				<path
					data-primary
					fill="none"
					stroke="var(--cord)"
					strokeWidth="7"
					strokeLinecap="round"
					opacity=".9"
				/>
				<path
					data-primary-dash
					fill="none"
					stroke="var(--bg)"
					strokeWidth="1.5"
					strokeDasharray="2 6"
					opacity=".5"
				/>
				{CORDS.map(
					(c, i) =>
						c.value != null && (
							<g key={c.x} data-label={i} opacity="0">
								<text className="k-label" textAnchor="middle">
									{c.label}
								</text>
								<text className="k-amt" textAnchor="middle" y="20">
									S/ {c.value}
								</text>
							</g>
						),
				)}
			</svg>
			<p className="k-note in" style={d("1.4s")}>
				<span className="alt">Cada nudo es un número.</span>
				<br />
				Centenas arriba, unidades abajo. Como en los khipus.
			</p>
		</div>
	);
}
