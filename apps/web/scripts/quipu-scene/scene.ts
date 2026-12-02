/**
 * The quipu of the landing as an SVG scene; render.ts turns each layer into images.
 * Cord colors are the light-theme tokens of styles.css. The light is Papel in the morning and
 * Papel mixed with Gustos at sunset.
 */

export const WIDTH = 2560;
export const HEIGHT = 1440;

export type Variant = "morning" | "sunset";
export type Layer = "poster" | "back" | "shadows" | "front";

const PAPER = "#faf7f1";
const INK = "#1d1610";
const COLORS = {
	needs: "#40617d",
	wants: "#be6438",
	savings: "#36705c",
	ink: INK,
	clay: "#b54d26",
} as const;
type Color = keyof typeof COLORS;

/** Pendant cords left to right, in groups like the ones of a real quipu. */
const GROUPS: Color[][] = [
	["needs", "needs", "wants", "savings"],
	["ink", "clay", "savings", "needs", "wants"],
	["savings", "savings", "ink", "wants"],
	["needs", "clay", "wants", "savings", "ink"],
	["wants", "needs", "savings", "clay"],
];
/** Cords hanging closer to the camera, out of focus. `sway` bends them, in pixels. */
const FRONT_CORDS: { color: Color; x: number; sway: number }[] = [
	{ color: "clay", x: 250, sway: 70 },
	{ color: "savings", x: 395, sway: -46 },
	{ color: "needs", x: 2210, sway: -64 },
];

const CORD = 22;
const MAIN = 34;
const FRONT = 34;
const SPACING = 88;
const GROUP_GAP = 150;
/** Distance below the main cord of the hundreds, tens and units of every pendant. */
const LEVELS = [150, 330, 520] as const;
/** Morning keeps this share of each level: the month has only started. */
const MORNING_SHARE = [0.7, 0.45, 0.3] as const;

type Light = {
	color: string;
	azimuth: number;
	elevation: number;
	diffuse: number;
	sheen: number;
	shadow: { dx: number; dy: number; blur: number; opacity: number };
};

const LIGHTS: Record<Variant, Light> = {
	morning: {
		color: PAPER,
		azimuth: 225,
		elevation: 42,
		diffuse: 1.08,
		sheen: 0.3,
		shadow: { dx: 30, dy: 44, blur: 10, opacity: 0.22 },
	},
	sunset: {
		color: mix(PAPER, COLORS.wants, 0.5),
		azimuth: 322,
		elevation: 20,
		diffuse: 1.62,
		sheen: 0.55,
		shadow: { dx: -72, dy: 34, blur: 15, opacity: 0.28 },
	},
};

type Point = { x: number; y: number };
type Curve = [Point, Point, Point, Point];
/** Single knots at the first two levels and turns of the long knot at the third. */
type Knots = [number, number, number];
type Pendant = { color: Color; curve: Curve; knots: Knots };

function mix(a: string, b: string, amount: number): string {
	const channel = (hex: string, index: number) =>
		Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
	const mixed = [0, 1, 2].map((index) =>
		Math.round(channel(a, index) * (1 - amount) + channel(b, index) * amount)
			.toString(16)
			.padStart(2, "0"),
	);
	return `#${mixed.join("")}`;
}

/** mulberry32: the same seed always draws the same quipu. */
function random(seed: number) {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const n = (value: number) => Math.round(value * 10) / 10;

function mainY(x: number): number {
	const t = (x + 80) / 2720;
	return 238 + 328 * t * (1 - t);
}

function at([p0, p1, p2, p3]: Curve, t: number): Point {
	const u = 1 - t;
	const a = u * u * u;
	const b = 3 * u * u * t;
	const c = 3 * u * t * t;
	const d = t * t * t;
	return {
		x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
		y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
	};
}

/** Point and angle (degrees from vertical) at a vertical distance from the start of the curve. */
function alongCurve(curve: Curve, depth: number): Point & { angle: number } {
	const target = curve[0].y + depth;
	let low = 0;
	let high = 1;
	for (let i = 0; i < 30; i++) {
		const mid = (low + high) / 2;
		if (at(curve, mid).y < target) low = mid;
		else high = mid;
	}
	const point = at(curve, low);
	const next = at(curve, Math.min(1, low + 0.01));
	const angle = (Math.atan2(next.x - point.x, next.y - point.y) * 180) / Math.PI;
	return { ...point, angle: -angle };
}

function pathOf([p0, p1, p2, p3]: Curve): string {
	return `M${n(p0.x)} ${n(p0.y)}C${n(p1.x)} ${n(p1.y)} ${n(p2.x)} ${n(p2.y)} ${n(p3.x)} ${n(p3.y)}`;
}

function pendants(variant: Variant): Pendant[] {
	const shape = random(7);
	const knots = random(11);
	const count = GROUPS.reduce((sum, group) => sum + group.length, 0);
	const span = (count - GROUPS.length) * SPACING + (GROUPS.length - 1) * GROUP_GAP;
	let x = (WIDTH - span) / 2 - SPACING;
	return GROUPS.flatMap((group, groupIndex) =>
		group.map((color, index) => {
			x += index === 0 && groupIndex > 0 ? GROUP_GAP : SPACING;
			const top = { x: x + (shape() - 0.5) * 10, y: 0 };
			top.y = mainY(top.x);
			const length = 660 + shape() * 360;
			const drift = (shape() - 0.5) * 34;
			const curve: Curve = [
				top,
				{ x: top.x + (shape() - 0.5) * 20, y: top.y + length * 0.35 },
				{ x: top.x + drift + (shape() - 0.5) * 16, y: top.y + length * 0.7 },
				{ x: top.x + drift, y: top.y + length },
			];
			const full: Knots = [
				1 + Math.floor(knots() * 3),
				1 + Math.floor(knots() * 4),
				2 + Math.floor(knots() * 6),
			];
			const kept = MORNING_SHARE.map((share) => knots() < share);
			return {
				color,
				curve,
				knots:
					variant === "sunset"
						? full
						: (full.map((value, level) => (kept[level] ? value : 0)) as Knots),
			};
		}),
	);
}

/** Turns of cord around an axis that runs top to bottom, like a long knot or a wrap. */
function coil(color: string, width: number, turn: number, turns: number): string {
	const parts: string[] = [];
	for (let i = 0; i < turns; i++) {
		const y = (i - (turns - 1) / 2) * turn;
		const tilt = i % 2 === 0 ? 6 : -5;
		parts.push(
			`<rect x="${n(-width / 2)}" y="${n(y - turn * 0.62)}" width="${n(width)}" height="${n(turn * 1.24)}" rx="${n(turn * 0.62)}" fill="${color}" transform="rotate(${tilt} 0 ${n(y)})"/>`,
		);
	}
	for (let i = 1; i < turns; i++) {
		const y = (i - turns / 2) * turn;
		const edge = width * 0.46;
		parts.push(
			`<path d="M${n(-edge)} ${n(y - 1)}Q0 ${n(y + turn * 0.34)} ${n(edge)} ${n(y - 1)}" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="${n(turn * 0.16)}" stroke-linecap="round"/>`,
			`<path d="M${n(-edge * 0.9)} ${n(y - turn * 0.22)}Q0 ${n(y + turn * 0.08)} ${n(edge * 0.9)} ${n(y - turn * 0.22)}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="${n(turn * 0.1)}" stroke-linecap="round"/>`,
		);
	}
	return parts.join("");
}

function singleKnot(color: string, width: number): string {
	const rx = width * 0.98;
	const ry = width * 0.8;
	return [
		`<ellipse rx="${n(rx)}" ry="${n(ry)}" fill="${color}"/>`,
		`<ellipse rx="${n(rx)}" ry="${n(ry)}" fill="url(#twist-h)"/>`,
		`<path d="M${n(-rx * 0.8)} ${n(-ry * 0.5)}Q0 ${n(ry * 0.16)} ${n(rx * 0.8)} ${n(ry * 0.38)}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="${n(width * 0.12)}" stroke-linecap="round"/>`,
		`<path d="M${n(-rx * 0.72)} ${n(-ry * 0.72)}Q0 ${n(-ry * 0.08)} ${n(rx * 0.74)} ${n(ry * 0.14)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="${n(width * 0.08)}" stroke-linecap="round"/>`,
	].join("");
}

function place(point: Point & { angle: number }, body: string): string {
	return `<g transform="translate(${n(point.x)} ${n(point.y)}) rotate(${n(point.angle)})">${body}</g>`;
}

/** The knots of one cord: clusters of single knots, then the long knot of the units. */
function cordKnots(
	curve: Curve,
	color: string,
	width: number,
	knots: Knots,
	levels: readonly number[],
): string {
	const parts: string[] = [];
	for (const level of [0, 1] as const) {
		const count = knots[level];
		for (let i = 0; i < count; i++) {
			const depth = levels[level] + (i - (count - 1) / 2) * width * 1.55;
			parts.push(place(alongCurve(curve, depth), singleKnot(color, width)));
		}
	}
	if (knots[2] > 0) {
		parts.push(
			place(alongCurve(curve, levels[2]), coil(color, width * 1.86, width * 0.64, knots[2])),
		);
	}
	return parts.join("");
}

function tassel(curve: Curve, color: string, width: number, seed: number): string {
	const end = curve[3];
	const fray = random(seed);
	const fibers: string[] = [];
	for (let i = 0; i < 6; i++) {
		const spread = (i - 2.5) * 0.11 + (fray() - 0.5) * 0.08;
		const length = width * (1.6 + fray() * 1.3);
		const tip = { x: end.x + Math.sin(spread) * length, y: end.y + Math.cos(spread) * length };
		fibers.push(
			`<path d="M${n(end.x)} ${n(end.y - 4)}Q${n(end.x + Math.sin(spread) * length * 0.3)} ${n(end.y + length * 0.55)} ${n(tip.x)} ${n(tip.y)}" fill="none" stroke="${color}" stroke-width="${n(width * (0.2 + fray() * 0.12))}" stroke-linecap="round"/>`,
		);
	}
	return fibers.join("");
}

function cordStroke(d: string, color: string, width: number, twist: string): string {
	return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#${twist})" stroke-width="${width}" stroke-linecap="round"/>`;
}

const MAIN_PATH = "M-80 238Q1280 402 2640 238";

function tubeFilter(
	id: string,
	light: Light,
	blur: number,
	fibers: string,
	surface: number,
): string {
	return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-100" y="-200" width="${WIDTH + 200}" height="${HEIGHT + 400}" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="5" result="fuzz"/>
<feDisplacementMap in="SourceGraphic" in2="fuzz" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="shape"/>
<feGaussianBlur in="shape" stdDeviation="${blur}" result="dome"/>
<feTurbulence type="fractalNoise" baseFrequency="${fibers}" numOctaves="3" seed="9" result="fiber"/>
<feComposite in="dome" in2="fiber" operator="arithmetic" k1="0" k2="1" k3="0.12" k4="0" result="height"/>
<feDiffuseLighting in="height" surfaceScale="${surface}" diffuseConstant="${light.diffuse}" lighting-color="${light.color}" result="diffuse"><feDistantLight azimuth="${light.azimuth}" elevation="${light.elevation}"/></feDiffuseLighting>
<feSpecularLighting in="height" surfaceScale="${surface}" specularConstant="${light.sheen}" specularExponent="11" lighting-color="${light.color}" result="specular"><feDistantLight azimuth="${light.azimuth}" elevation="${light.elevation}"/></feSpecularLighting>
<feComposite in="shape" in2="diffuse" operator="arithmetic" k1="1.02" k2="0.16" k3="0" k4="0" result="lit"/>
<feComposite in="specular" in2="shape" operator="in" result="sheen"/>
<feComposite in="lit" in2="sheen" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="0" result="done"/>
<feComposite in="done" in2="shape" operator="in"/>
</filter>`;
}

function defs(light: Light): string {
	const { dx, dy, blur, opacity } = light.shadow;
	return `<defs>
<linearGradient id="ridge" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
</linearGradient>
<pattern id="twist-v" width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(48)"><rect width="17" height="17" fill="url(#ridge)"/></pattern>
<pattern id="twist-h" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><rect width="20" height="20" fill="url(#ridge)"/></pattern>
<pattern id="twist-f" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(48)"><rect width="30" height="30" fill="url(#ridge)"/></pattern>
${tubeFilter("tube-v", light, 6.5, "1.1 0.035", 10)}
${tubeFilter("tube-h", light, 10, "0.035 1.1", 12)}
${tubeFilter("tube-k", light, 6, "0.05 1.2", 9)}
${tubeFilter("tube-f", light, 10, "0.9 0.03", 13)}
<filter id="depth" filterUnits="userSpaceOnUse" x="-100" y="-200" width="${WIDTH + 200}" height="${HEIGHT + 400}"><feGaussianBlur stdDeviation="3.4"/></filter>
<filter id="shadow" filterUnits="userSpaceOnUse" x="-300" y="-300" width="${WIDTH + 600}" height="${HEIGHT + 600}" color-interpolation-filters="sRGB">
<feOffset in="SourceAlpha" dx="${dx}" dy="${dy}" result="near"/>
<feGaussianBlur in="near" stdDeviation="${blur}" result="nearBlur"/>
<feOffset in="SourceAlpha" dx="${dx * 1.9}" dy="${dy * 1.9}" result="far"/>
<feGaussianBlur in="far" stdDeviation="${blur * 3.4}" result="farBlur"/>
<feFlood flood-color="${INK}" flood-opacity="${opacity}"/>
<feComposite in2="nearBlur" operator="in" result="nearShadow"/>
<feFlood flood-color="${INK}" flood-opacity="${n(opacity * 0.4 * 100) / 100}"/>
<feComposite in2="farBlur" operator="in" result="farShadow"/>
<feMerge><feMergeNode in="farShadow"/><feMergeNode in="nearShadow"/></feMerge>
</filter>
<linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".11" stop-color="#fff"/></linearGradient>
<mask id="front-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#fade)"/></mask>
</defs>`;
}

/** Pendants, main cord and knots, in that order: each pendant hangs from behind the main cord. */
function backCords(
	cords: Pendant[],
	paint?: string,
): { pendants: string; main: string; knots: string } {
	const color = (cord: Pendant) => paint ?? COLORS[cord.color];
	return {
		pendants: cords
			.map(
				(cord, index) =>
					cordStroke(pathOf(cord.curve), color(cord), CORD, "twist-v") +
					tassel(cord.curve, color(cord), CORD, 100 + index),
			)
			.join(""),
		main: cordStroke(MAIN_PATH, paint ?? INK, MAIN, "twist-h"),
		knots: cords
			.map((cord) => {
				const wrap = place(
					{ ...cord.curve[0], angle: 0 },
					coil(color(cord), CORD * 1.24, MAIN * 0.72, 2),
				);
				const binding = place(
					alongCurve(cord.curve, cord.curve[3].y - cord.curve[0].y - 8),
					coil(color(cord), CORD * 1.3, CORD * 0.5, 2),
				);
				return wrap + cordKnots(cord.curve, color(cord), CORD, cord.knots, LEVELS) + binding;
			})
			.join(""),
	};
}

function frontCords(variant: Variant): string {
	return FRONT_CORDS.map(({ color, x, sway }, index) => {
		const curve: Curve = [
			{ x, y: -60 },
			{ x: x + sway, y: 520 },
			{ x: x - sway * 0.6, y: 1000 },
			{ x: x + sway * 0.35, y: HEIGHT + 80 },
		];
		const hex = COLORS[color];
		const knots: Knots =
			variant === "sunset"
				? [2 + (index % 2), 1 + ((index + 1) % 3), 3 + index]
				: [index === 1 ? 0 : 1, 0, index === 2 ? 3 : 0];
		return `<g filter="url(#tube-f)">${cordStroke(pathOf(curve), hex, FRONT, "twist-f")}</g><g filter="url(#tube-k)">${cordKnots(curve, hex, FRONT, knots, [560, 800, 1060])}</g>`;
	}).join("");
}

export function buildScene(variant: Variant, layer: Layer): string {
	const light = LIGHTS[variant];
	const cords = pendants(variant);
	const parts: string[] = [];
	if (layer === "poster" || layer === "shadows") {
		const solid = backCords(cords, "#000");
		parts.push(`<g filter="url(#shadow)">${solid.pendants}${solid.main}${solid.knots}</g>`);
	}
	if (layer === "poster" || layer === "back") {
		const lit = backCords(cords);
		parts.push(
			`<g filter="url(#tube-v)">${lit.pendants}</g>`,
			`<g filter="url(#tube-h)">${lit.main}</g>`,
			`<g filter="url(#tube-k)">${lit.knots}</g>`,
		);
	}
	if (layer === "poster" || layer === "front") {
		parts.push(`<g mask="url(#front-fade)"><g filter="url(#depth)">${frontCords(variant)}</g></g>`);
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" style="display:block">${defs(light)}${parts.join("")}</svg>`;
}
