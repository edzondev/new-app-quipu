// The landing's script, copied from the design. It only adds the types, "Sistema" from the app's
// theme, and a cleanup so leaving the page stops its listeners and its animation.

const STORAGE_KEY = "quipu-theme";

/**
 * Runs inline in <head>, before the first paint. The app saves "system" too: anything that is not
 * "light" or "dark" follows the device.
 */
export const LANDING_THEME_SCRIPT = `{let m=null;try{m=localStorage.getItem("${STORAGE_KEY}")}catch(e){}if(m!=="light"&&m!=="dark")m=null;const v=document.documentElement.dataset.theme;document.documentElement.dataset.theme=m||(v==="light"||v==="dark"?v:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"));}`;

const NS = "http://www.w3.org/2000/svg";
const check =
	'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg>';
const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/* ---------- content ---------- */
const CMP = [
	["Te dice cuánto puedes gastar hoy", "Sí", "Haciendo cuentas", "No"],
	["Anotas hablando, sin llenar formularios", "Sí", "No", "No"],
	["Le preguntas cuánto gastaste en algo", "Sí", "Con fórmulas", "No"],
	["Te avisa antes de quedarte corto", "Con Plus", "No", "No"],
	["Para parejas, cada uno con lo suyo", "Próximamente, con Plus", "Complicado", "No"],
	["Precio", "Gratis lo básico", "Gratis", "Gratis"],
];
const PLANS: Record<string, string[]> = {
	free: [
		"Anota por voz o escribiendo",
		"Sobres y tu número del día",
		"Metas de ahorro",
		"3 preguntas al mes a tu plata",
		"2 reglas por comercio",
		"Bloqueo con huella o rostro",
		"Exporta tus movimientos en CSV",
	],
	plus: [
		"Todo lo de Gratis",
		"Pregúntale a tu plata sin límite",
		"Avisos antes de quedarte corto",
		"Todas las reglas por comercio que quieras",
		"Anota los avisos de Yape y Plin (Android)",
		"Nuestro espacio, para los dos (próximamente)",
	],
};
const FAQ = [
	[
		"¿Tengo que conectar mi banco?",
		"No. Tú anotas tus ingresos y gastos, hablando o escribiendo. Quipu nunca entra a tu cuenta bancaria. Con Plus, en Android, puede leer los avisos de Yape y Plin para proponerte el movimiento.",
	],
	[
		"¿Está en soles?",
		"Sí. Tus movimientos, sobres y metas se llevan en soles (S/). Pensado para tu día a día en Perú.",
	],
	[
		"¿Qué pasa si se acaba mi Plus?",
		"Tus datos se quedan. Puedes seguir usando las funciones del plan Gratis.",
	],
	[
		"¿Funciona en el celular?",
		"Sí, puedes usar la web desde el navegador de tu celular. La app para Android viene pronto.",
	],
	[
		"¿Necesito saber de finanzas?",
		"No. Empieza con lo que tienes hoy y anota tus movimientos. Quipu separa tu dinero en sobres y te muestra cuánto puedes gastar cada día.",
	],
];

type Point = { x: number; y: number; vx: number };
type Knot = { t: number; el: SVGElement };
type Cord = {
	x: number;
	len: number;
	w: number;
	color: string;
	phase: number;
	label?: string;
	value?: number;
};

function byId(id: string) {
	const el = document.getElementById(id);
	if (!el) throw new Error(`Falta #${id} en la landing`);
	return el;
}

/** Starts the landing on the page that holds landing.html. Returns what stops it. */
export function startLanding() {
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const observers: IntersectionObserver[] = [];
	let stopped = false;

	/* ---------- theme toggle ---------- */
	const root = document.documentElement;
	const tbtn = byId("theme");
	const syncTheme = () => {
		const light = root.dataset.theme === "light";
		tbtn.setAttribute("aria-label", light ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
		const label = tbtn.querySelector(".tl");
		if (label) label.textContent = light ? "Modo oscuro" : "Modo claro";
		const meta = document.querySelector<HTMLMetaElement>("meta[name=theme-color]");
		if (meta) meta.content = light ? "#faf6f0" : "#151210";
	};
	tbtn.addEventListener("click", () => {
		const next = root.dataset.theme === "light" ? "dark" : "light";
		if (!reduce) {
			root.classList.add("swap");
			setTimeout(() => root.classList.remove("swap"), 350);
		}
		root.dataset.theme = next;
		// The rest of the app reads the `dark` class.
		root.classList.toggle("dark", next === "dark");
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Storage can be blocked; the theme still applies until the page closes.
		}
		syncTheme();
	});
	syncTheme();

	/* ---------- content ---------- */
	document
		.querySelector(".cmp")
		?.insertAdjacentHTML(
			"beforeend",
			CMP.map(
				(r) =>
					`<div class="cmp-row" role="row"><div role="rowheader">${esc(r[0])}</div><div class="q" role="cell">${/^(Sí|Con Plus)/.test(r[1]) ? `<span class="yes">${check}${esc(r[1])}</span>` : esc(r[1])}</div><div role="cell">${esc(r[2])}</div><div role="cell">${esc(r[3])}</div></div>`,
			).join(""),
		);
	for (const ul of document.querySelectorAll<HTMLElement>("[data-list]"))
		ul.innerHTML = (PLANS[ul.dataset.list ?? ""] ?? [])
			.map((t) => `<li>${check}${esc(t)}</li>`)
			.join("");
	byId("faq-list").innerHTML = FAQ.map(
		([q, a], i) =>
			`<details class="qa" name="faq"${i ? "" : " open"}><summary>${esc(q)}<span class="pm" aria-hidden="true"></span></summary><p>${esc(a)}</p></details>`,
	).join("");

	/* ---------- manifesto: words light up with scroll ---------- */
	const man = byId("manifesto");
	const words: HTMLSpanElement[] = [];
	// A copy: replacing nodes while walking the live list would skip some.
	for (const node of Array.from(man.childNodes)) {
		const cls = node instanceof HTMLElement ? node.dataset.c : "";
		const text = node.textContent ?? "";
		const frag = document.createDocumentFragment();
		for (const part of text.split(/(\s+)/)) {
			if (!part) continue;
			if (/^\s+$/.test(part)) {
				frag.append(part);
				continue;
			}
			const s = document.createElement("span");
			s.className = "w" + (cls ? " " + cls : "");
			s.textContent = part;
			words.push(s);
			frag.append(s);
		}
		node.replaceWith(frag);
	}
	function litWords() {
		const r = man.getBoundingClientRect(),
			vh = innerHeight;
		const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
		const n = Math.round(p * words.length);
		words.forEach((w, i) => w.classList.toggle("lit", i < n));
	}
	if (reduce) words.forEach((w) => w.classList.add("lit"));
	else {
		addEventListener("scroll", litWords, { passive: true });
		litWords();
	}

	/* ---------- count-up ---------- */
	function countUp(el: HTMLElement) {
		const target = parseFloat(el.dataset.count ?? "0"),
			split = "split" in el.dataset;
		const fmt = (v: number) => {
			const s = v.toFixed(2);
			if (!split) return s;
			const [a, b] = s.split(".");
			return `${a}<span class="dec">.${b}</span>`;
		};
		if (reduce) {
			el.innerHTML = fmt(target);
			return;
		}
		const t0 = performance.now(),
			dur = 1400;
		const tick = (now: number) => {
			const k = Math.min(1, (now - t0) / dur),
				e = 1 - Math.pow(1 - k, 4);
			el.innerHTML = fmt(target * e);
			if (k < 1 && !stopped) requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}
	document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
		el.innerHTML = "0.00";
		if ("split" in el.dataset) el.innerHTML = '0<span class="dec">.00</span>';
	});

	/* ---------- reveal on view ---------- */
	const io = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				e.target.classList.add("on");
				e.target.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
				io.unobserve(e.target);
			}
		},
		{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
	);
	observers.push(io);
	document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

	/* ---------- the khipu ---------- */
	const svg = byId("khipu");
	const W = 600,
		TOP = 70,
		LS = 0.86;
	const mk = (tag: string, attrs: Record<string, string | number>, parent: Element = svg) => {
		const el = document.createElementNS(NS, tag);
		for (const k in attrs) el.setAttribute(k, String(attrs[k]));
		parent.append(el);
		return el;
	};

	const defs = mk("defs", {});
	defs.innerHTML = `<radialGradient id="kn" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
<linearGradient id="fadeBottom" x1="0" y1="0" x2="0" y2="1"><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="km"><rect x="-200" y="-200" width="1000" height="1200" fill="url(#fadeBottom)"/></mask>`;

	// primary cord
	const primary = mk("path", {
		fill: "none",
		stroke: "var(--cord)",
		"stroke-width": 7,
		"stroke-linecap": "round",
		opacity: 0.9,
	});
	const primaryDash = mk("path", {
		fill: "none",
		stroke: "var(--bg)",
		"stroke-width": 1.5,
		"stroke-dasharray": "2 6",
		opacity: 0.5,
	});

	// a value like 530 -> knots: 5 at hundreds, 3 at tens, 0 at units
	const digits = (v: number) => [Math.floor(v / 100) % 10, Math.floor(v / 10) % 10, v % 10];
	const CORDS: Cord[] = [
		{ x: 120, len: 470, w: 1.6, color: "var(--thin)", phase: 2.1 },
		{ x: 190, len: 560, w: 9, color: "var(--needs)", phase: 0, label: "Necesidades", value: 530 },
		{ x: 262, len: 420, w: 1.6, color: "var(--thin)", phase: 1.3 },
		{ x: 330, len: 600, w: 9, color: "var(--wants)", phase: 1.1, label: "Gustos", value: 292 },
		{ x: 400, len: 450, w: 1.6, color: "var(--thin)", phase: 0.4 },
		{ x: 470, len: 540, w: 9, color: "var(--savings)", phase: 2.4, label: "Ahorro", value: 266 },
		{ x: 535, len: 380, w: 1.6, color: "var(--thin)", phase: 3.1 },
	];
	const SEG = 22;
	const g = mk("g", { mask: "url(#km)" });
	svg.insertBefore(g, primary);
	const cords = CORDS.map((c) => {
		const el = mk(
			"path",
			{ fill: "none", stroke: c.color, "stroke-width": c.w, "stroke-linecap": "round" },
			g,
		);
		const pts: Point[] = Array.from({ length: SEG + 1 }, (_, i) => ({
			x: c.x,
			y: TOP + (c.len * LS * i) / SEG,
			vx: 0,
		}));
		const knots: Knot[] = [];
		let ply: SVGElement | null = null;
		let labelEl: SVGElement | null = null;
		if (c.value != null) {
			ply = mk(
				"path",
				{
					fill: "none",
					stroke: "var(--bg)",
					"stroke-width": 1.4,
					"stroke-dasharray": "1.5 6",
					opacity: 0.35,
				},
				g,
			);
			const d = digits(c.value);
			const zones = [0.24, 0.5, 0.74];
			d.forEach((n, z) => {
				for (let k = 0; k < n; k++) {
					const t = zones[z] + (k - (n - 1) / 2) * 0.026;
					const knot = mk("g", {}, g);
					mk("ellipse", { rx: 8.5, ry: 6.2, fill: c.color }, knot);
					mk("ellipse", { rx: 8.5, ry: 6.2, fill: "url(#kn)" }, knot);
					knots.push({ t, el: knot });
				}
			});
			labelEl = mk("g", {});
			mk("text", { class: "k-label", "text-anchor": "middle" }, labelEl).textContent =
				c.label ?? "";
			mk("text", { class: "k-amt", "text-anchor": "middle", y: 20 }, labelEl).textContent =
				"S/ " + c.value;
		}
		return { ...c, el, pts, knots, ply, labelEl };
	});

	// pointer (spring-smoothed, like a hand brushing the cords)
	const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
	const toLocal = (e: PointerEvent) => {
		const r = svg.getBoundingClientRect();
		return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (720 / r.height) };
	};
	svg.parentElement?.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse") return;
		const p = toLocal(e);
		if (!ptr.ton) {
			ptr.x = p.x;
			ptr.y = p.y;
		}
		ptr.tx = p.x;
		ptr.ty = p.y;
		ptr.ton = 1;
	});
	svg.parentElement?.addEventListener("pointerleave", () => {
		ptr.ton = 0;
	});

	const smooth = (pts: { x: number; y: number }[]) => {
		let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
		for (let i = 1; i < pts.length - 1; i++) {
			const mx = (pts[i].x + pts[i + 1].x) / 2,
				my = (pts[i].y + pts[i + 1].y) / 2;
			d += ` Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
		}
		const l = pts[pts.length - 1];
		return d + ` L${l.x.toFixed(1)} ${l.y.toFixed(1)}`;
	};
	const at = (pts: Point[], t: number) => {
		const f = t * SEG,
			i = Math.min(SEG - 1, Math.floor(f)),
			r = f - i;
		const a = pts[i],
			b = pts[i + 1];
		return {
			x: a.x + (b.x - a.x) * r,
			y: a.y + (b.y - a.y) * r,
			ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
		};
	};
	const easeOut = (k: number) => 1 - Math.pow(1 - k, 4);

	let start: number | null = null,
		visible = true;
	const svgIo = new IntersectionObserver(([e]) => {
		visible = e.isIntersecting;
		if (visible) requestAnimationFrame(frame);
	});
	observers.push(svgIo);
	svgIo.observe(svg);

	function frame(now: number) {
		if (stopped) return;
		if (start == null) start = now;
		const t = (now - start) / 1000;
		const intro = reduce ? 1 : easeOut(Math.min(1, Math.max(0, (t - 0.35) / 1.5)));
		// spring the pointer toward its target
		ptr.x += (ptr.tx - ptr.x) * 0.07;
		ptr.y += (ptr.ty - ptr.y) * 0.07;
		ptr.on += (ptr.ton - ptr.on) * 0.04;

		// primary cord sags slightly
		const sag = 10 + Math.sin(t * 0.8) * 2;
		const pPts = [];
		for (let i = 0; i <= 20; i++) {
			const x = 40 + (520 * i) / 20;
			pPts.push({ x, y: TOP - 4 + Math.sin((Math.PI * i) / 20) * sag });
		}
		const pd = smooth(pPts);
		primary.setAttribute("d", pd);
		primaryDash.setAttribute("d", pd);
		const pDraw = reduce ? 1 : easeOut(Math.min(1, t / 0.9));
		primary.style.strokeDasharray = "600";
		primary.style.strokeDashoffset = String(600 * (1 - pDraw));

		for (const c of cords) {
			const top = TOP - 4 + Math.sin((Math.PI * (c.x - 40)) / 520) * sag;
			const L = c.len * LS * intro;
			for (let i = 0; i <= SEG; i++) {
				const s = i / SEG,
					p = c.pts[i];
				const y = top + L * s;
				const sway = reduce
					? 0
					: Math.sin(t * 0.7 + c.phase + s * 2.2) * 9 * Math.pow(s, 1.4) +
						Math.sin(t * 1.3 + c.phase * 2) * 2 * s;
				// pointer push
				let push = 0;
				const dx = p.x - ptr.x,
					dy = y - ptr.y,
					dist = Math.hypot(dx, dy);
				if (dist < 170) {
					const f = 1 - dist / 170;
					push = Math.tanh(dx / 40) * f * f * (3 - 2 * f) * 22 * Math.min(1, s * 2) * ptr.on;
				}
				const target = c.x + sway + push;
				// spring per point
				p.vx = (p.vx + (target - p.x) * 0.045) * 0.86;
				p.x = i === 0 ? c.x : p.x + p.vx;
				p.y = y;
			}
			const d = smooth(c.pts);
			c.el.setAttribute("d", d);
			if (c.ply) c.ply.setAttribute("d", d);
			for (const k of c.knots) {
				const pos = at(c.pts, k.t);
				const appear = reduce ? 1 : Math.min(1, Math.max(0, (intro - k.t) * 6));
				const sc = 0.55 + 0.45 * easeOut(appear);
				k.el.setAttribute(
					"transform",
					`translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) rotate(${(pos.ang - 90).toFixed(1)}) scale(${sc.toFixed(3)})`,
				);
				k.el.setAttribute("opacity", appear.toFixed(2));
			}
			if (c.labelEl) {
				const end = c.pts[SEG];
				c.labelEl.setAttribute(
					"transform",
					`translate(${end.x.toFixed(1)} ${(end.y + 30).toFixed(1)})`,
				);
				c.labelEl.setAttribute("opacity", Math.max(0, (intro - 0.85) * 6.6).toFixed(2));
			}
		}
		if (visible && !(reduce && t > 0.1)) requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);

	/* ---------- final band: three cords drawing across ---------- */
	const fc = byId("final-cords");
	const FC = [
		["var(--needs)", "M-40 60 C260 80 360 210 700 190 S1120 70 1440 130"],
		["var(--wants)", "M-40 120 C280 140 400 250 720 220 S1140 120 1440 180"],
		["var(--savings)", "M-40 180 C300 200 440 280 740 250 S1160 170 1440 230"],
	];
	fc.innerHTML = FC.map(
		([c, d], i) =>
			`<path d="${d}" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round" pathLength="1" class="fcp" style="stroke-dasharray:1;stroke-dashoffset:${reduce ? 0 : 1};transition:stroke-dashoffset 1.8s cubic-bezier(.23,1,.32,1) ${i * 0.12}s"/>`,
	).join("");
	const fcIo = new IntersectionObserver(
		([e], o) => {
			if (e.isIntersecting) {
				fc.querySelectorAll<SVGElement>(".fcp").forEach((p) => (p.style.strokeDashoffset = "0"));
				o.disconnect();
			}
		},
		{ threshold: 0.3 },
	);
	observers.push(fcIo);
	fcIo.observe(fc);

	return () => {
		stopped = true;
		removeEventListener("scroll", litWords);
		for (const o of observers) o.disconnect();
	};
}
