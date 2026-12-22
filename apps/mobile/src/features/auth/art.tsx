// The design's illustrations (docs/diseno-v2/Main.dc.html). First use is where Quipu allows itself
// some delight: the welcome quipu draws itself, and accepting ties a knot.
import { useEffect } from "react";
import Animated, {
	type SharedValue,
	Easing,
	useAnimatedProps,
	useSharedValue,
	withDelay,
	withRepeat,
	withSequence,
	withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { useColor } from "@/lib/icons";
import { easeOut } from "@/lib/ui";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedG = Animated.createAnimatedComponent(G);

const knotEasing = Easing.bezier(0.34, 1.5, 0.64, 1);
const beadEasing = Easing.bezier(0.34, 1.4, 0.64, 1);

/** A value that goes from 0 to 1 once, after `delay`. */
function useOnce(delay: number, duration: number, easing = easeOut) {
	const progress = useSharedValue(0);
	useEffect(() => {
		progress.value = withDelay(delay, withTiming(1, { duration, easing }));
	}, [progress, delay, duration, easing]);
	return progress;
}

/** A stroke that draws itself. `length` is a little over the path's length. */
function Draw({
	d,
	length,
	color,
	width,
	delay,
	duration,
}: {
	d: string;
	length: number;
	color?: string;
	width: number;
	delay: number;
	duration: number;
}) {
	const progress = useOnce(delay, duration);
	const animatedProps = useAnimatedProps(() => ({
		strokeDashoffset: length * (1 - progress.value),
	}));
	return (
		<AnimatedPath
			d={d}
			stroke={color}
			strokeWidth={width}
			strokeLinecap="round"
			fill="none"
			strokeDasharray={[length, length]}
			animatedProps={animatedProps}
		/>
	);
}

/** A round knot that pops in. */
function Knot({ cx, cy, color, delay }: { cx: number; cy: number; color?: string; delay: number }) {
	const progress = useOnce(delay, 320, knotEasing);
	const animatedProps = useAnimatedProps(() => ({
		rx: 7.4 * (0.4 + 0.6 * progress.value),
		ry: 5.8 * (0.4 + 0.6 * progress.value),
		opacity: Math.min(1, progress.value),
	}));
	return <AnimatedEllipse cx={cx} cy={cy} fill={color} animatedProps={animatedProps} />;
}

/** The long knot: a pill with two turns. */
function LongKnot({
	x,
	y,
	color,
	paper,
	delay,
}: {
	x: number;
	y: number;
	color?: string;
	paper?: string;
	delay: number;
}) {
	const progress = useOnce(delay, 320, knotEasing);
	const animatedProps = useAnimatedProps(() => ({ opacity: Math.min(1, progress.value) }));
	return (
		<AnimatedG animatedProps={animatedProps}>
			<Rect x={x} y={y} width={11} height={24} rx={5.5} fill={color} />
			<Path
				d={`M${x + 1.5} ${y + 8}l8 -3M${x + 1.5} ${y + 15}l8 -3`}
				stroke={paper}
				strokeOpacity={0.55}
				strokeWidth={1.4}
				strokeLinecap="round"
			/>
		</AnimatedG>
	);
}

/** The small bead at a cord's end. */
function End({ cx, cy, color, delay }: { cx: number; cy: number; color?: string; delay: number }) {
	const progress = useOnce(delay, 320, knotEasing);
	const animatedProps = useAnimatedProps(() => ({
		r: 3.6 * (0.4 + 0.6 * progress.value),
		opacity: Math.min(1, progress.value),
	}));
	return <AnimatedCircle cx={cx} cy={cy} fill={color} animatedProps={animatedProps} />;
}

type Tone = "clay" | "ink" | "amber";
type CordKnot = { at: [number, number]; long?: boolean };

// The six cords of the welcome quipu, from the prototype's SVG.
const CORDS: { d: string; length: number; tone: Tone; knots: CordKnot[]; end: [number, number] }[] =
	[
		{
			d: "M62 55.8C67 132.1 57 208.4 64 273.8",
			length: 230,
			tone: "clay",
			knots: [
				{ at: [63.4, 118] },
				{ at: [62, 176] },
				{ at: [61.7, 188] },
				{ at: [56.2, 224], long: true },
			],
			end: [64, 273.8],
		},
		{
			d: "M108 59C103 150.7 113 242.4 106 321",
			length: 270,
			tone: "ink",
			knots: [
				{ at: [106.6, 124] },
				{ at: [102.4, 184], long: true },
				{ at: [108.6, 252] },
				{ at: [108.5, 264] },
			],
			end: [106, 321],
		},
		{
			d: "M150 60.6C155 129.2 145 197.8 152 256.6",
			length: 205,
			tone: "amber",
			knots: [{ at: [151, 132] }, { at: [150.7, 144] }, { at: [143.9, 192], long: true }],
			end: [152, 256.6],
		},
		{
			d: "M214 60.6C209 143.9 219 227.2 212 298.6",
			length: 248,
			tone: "clay",
			knots: [{ at: [212.6, 120] }, { at: [213.8, 182] }, { at: [209, 236], long: true }],
			end: [212, 298.6],
		},
		{
			d: "M258 58.9C263 131 253 203.1 260 264.9",
			length: 215,
			tone: "amber",
			knots: [{ at: [253.5, 124], long: true }, { at: [257.5, 196] }, { at: [257.4, 208] }],
			end: [260, 264.9],
		},
		{
			d: "M302 55.8C297 143.3 307 230.8 300 305.8",
			length: 260,
			tone: "ink",
			knots: [
				{ at: [300.7, 128] },
				{ at: [300.8, 140] },
				{ at: [302.4, 210] },
				{ at: [296.8, 250], long: true },
			],
			end: [300, 305.8],
		},
	];

// The voice: seven bars that rise, pulse and fade before the bead falls.
const BARS: [number, number][] = [
	[156, 10],
	[164, 18],
	[172, 28],
	[180, 22],
	[188, 28],
	[196, 16],
	[204, 10],
];

function WaveBar({
	x,
	height,
	scale,
	opacity,
	color,
}: {
	x: number;
	height: number;
	scale: SharedValue<number>;
	opacity: SharedValue<number>;
	color?: string;
}) {
	const animatedProps = useAnimatedProps(() => ({
		height: height * scale.value,
		y: 22 - (height * scale.value) / 2,
		opacity: opacity.value,
	}));
	return <AnimatedRect x={x} width={4} rx={2} fill={color} animatedProps={animatedProps} />;
}

/** Bienvenida: your voice becomes knots on colored cords, one for each spend. About 2.6 s. */
export function WelcomeArt() {
	const clay = useColor("--color-primary");
	const clayDark = useColor("--color-primary-strong");
	const ink = useColor("--color-foreground");
	const amber = useColor("--color-warning");
	const amberDark = useColor("--color-warning-foreground");
	const paper = useColor("--color-background");
	const stroke: Record<Tone, string | undefined> = { clay, ink, amber };
	const knot: Record<Tone, string | undefined> = { clay: clayDark, ink: clay, amber: amberDark };
	const end: Record<Tone, string | undefined> = { clay, ink, amber };

	const scale = useSharedValue(0.2);
	const opacity = useSharedValue(0);
	useEffect(() => {
		scale.value = withSequence(
			withTiming(1, { duration: 220 }),
			withDelay(480, withRepeat(withTiming(0.45, { duration: 280 }), 2, true)),
			withDelay(140, withTiming(0.1, { duration: 250 })),
		);
		opacity.value = withSequence(
			withTiming(1, { duration: 220 }),
			withDelay(1180, withTiming(0, { duration: 250 })),
		);
	}, [scale, opacity]);

	const bead = useOnce(1450, 500, beadEasing);
	const beadProps = useAnimatedProps(() => ({
		cy: 61 - 40 * (1 - bead.value),
		r: 8 * (0.5 + 0.5 * bead.value),
		opacity: Math.min(1, bead.value),
	}));

	return (
		<Svg
			width={330}
			height={308}
			viewBox="0 0 364 340"
			accessibilityLabel="Un quipu: tu voz se vuelve nudos en cuerdas de colores, uno por cada gasto."
		>
			{BARS.map(([x, height]) => (
				<WaveBar key={x} x={x} height={height} scale={scale} opacity={opacity} color={clay} />
			))}
			<Draw
				d="M24 52C130 64 234 64 340 52"
				length={325}
				color={ink}
				width={6}
				delay={0}
				duration={700}
			/>
			<Circle cx={22} cy={52} r={7} fill={ink} />
			{CORDS.map((cord, index) => (
				<G key={cord.d}>
					<Draw
						d={cord.d}
						length={cord.length}
						color={stroke[cord.tone]}
						width={4.6}
						delay={1600 + index * 100}
						duration={600}
					/>
					{cord.knots.map(({ at: [x, y], long }) =>
						long ? (
							<LongKnot
								key={y}
								x={x}
								y={y}
								color={knot[cord.tone]}
								paper={paper}
								delay={1950 + index * 100}
							/>
						) : (
							<Knot key={y} cx={x} cy={y} color={knot[cord.tone]} delay={1950 + index * 100} />
						),
					)}
					<End
						cx={cord.end[0]}
						cy={cord.end[1]}
						color={end[cord.tone]}
						delay={1950 + index * 100}
					/>
				</G>
			))}
			<AnimatedCircle cx={182} fill={clay} animatedProps={beadProps} />
		</Svg>
	);
}

/** Antes de seguir: a cord without knots, until the person accepts. */
export function ConsentArt({ tied }: { tied: boolean }) {
	const warm = useColor("--color-warm");
	const ink = useColor("--color-foreground");
	const clay = useColor("--color-primary");
	return (
		<Svg width={150} height={150} viewBox="0 0 150 150">
			<Circle cx={75} cy={75} r={70} fill={warm} />
			<Path
				d="M30 49C58 55 92 55 120 49"
				stroke={ink}
				strokeWidth={5}
				fill="none"
				strokeLinecap="round"
			/>
			<Circle cx={29} cy={49} r={5.6} fill={ink} />
			<Path
				d="M75 54C78 76 72 98 75 118"
				stroke={clay}
				strokeWidth={4.6}
				fill="none"
				strokeLinecap="round"
			/>
			<Circle cx={75} cy={118} r={4} fill={clay} />
			{tied ? <ConsentKnot /> : null}
		</Svg>
	);
}

/** Its own component, so that it pops in each time the box is ticked. */
function ConsentKnot() {
	const dark = useColor("--color-primary-strong");
	const paper = useColor("--color-background");
	const progress = useOnce(0, 320, knotEasing);
	const animatedProps = useAnimatedProps(() => ({ opacity: Math.min(1, progress.value) }));
	return (
		<AnimatedG animatedProps={animatedProps}>
			<Rect x={65} y={73} width={20} height={31} rx={9.5} fill={dark} />
			<Path
				d="M68.5 84l13 -4M68.5 91l13 -4M68.5 98l13 -4"
				stroke={paper}
				strokeOpacity={0.6}
				strokeWidth={1.6}
				strokeLinecap="round"
			/>
		</AnimatedG>
	);
}
