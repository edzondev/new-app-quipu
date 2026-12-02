import { cn } from "cn";
import { useRef, useState } from "react";
import { useInView, useMedia } from "../motion";

/** The images come from scripts/quipu-scene/render.ts. */
const BASE = "/landing/quipu";
const POSTER_WIDTHS = [1280, 1920, 2560];
const LAYER_WIDTHS = { shadows: [1280], back: [1600, 2560], front: [1600, 2560] };
const PHONE_WIDTHS = [720, 1080];
/** Layers only where a mouse can move them: wide screens that allow motion. */
const LAYERED =
	"(pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)";

export type SceneVariant = "morning" | "sunset";
type LayerName = keyof typeof LAYER_WIDTHS;

const srcSet = (name: string, widths: number[], format: "avif" | "webp") =>
	widths.map((width) => `${BASE}/${name}-${width}.${format} ${width}w`).join(", ");

/** Moves with the mouse by `--depth` × 12 px (the hero sets --mx and --my) and sways slowly. */
function Layer({
	variant,
	name,
	depth,
	onLoad,
}: {
	variant: SceneVariant;
	name: LayerName;
	depth: number;
	onLoad?: () => void;
}) {
	const [loaded, setLoaded] = useState(false);
	const widths = LAYER_WIDTHS[name];
	return (
		<picture
			className="quipu-parallax absolute inset-0"
			style={{ "--depth": depth } as React.CSSProperties}
		>
			<source
				type="image/avif"
				srcSet={srcSet(`${variant}-${name}`, widths, "avif")}
				sizes="100vw"
			/>
			<img
				src={`${BASE}/${variant}-${name}-${widths[0]}.webp`}
				srcSet={srcSet(`${variant}-${name}`, widths, "webp")}
				sizes="100vw"
				width={2560}
				height={1440}
				alt=""
				decoding="async"
				onLoad={() => {
					setLoaded(true);
					onLoad?.();
				}}
				className={cn(
					"quipu-sway size-full transition-opacity duration-500",
					name === "front" && "quipu-sway-front",
					!loaded && "opacity-0",
				)}
			/>
		</picture>
	);
}

/**
 * The quipu behind the content: the poster first (with its own crop for phones), then, on wide
 * screens with a mouse, the shadows and back cords in separate layers for depth.
 */
export function QuipuScene({
	variant,
	priority = false,
	className,
}: {
	variant: SceneVariant;
	priority?: boolean;
	className?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const onScreen = useInView(ref, "200px");
	const layered = useMedia(LAYERED);
	const [layersLoaded, setLayersLoaded] = useState(0);
	const poster = `${variant}-poster`;
	const phone = `${variant}-phone`;
	return (
		<div
			ref={ref}
			aria-hidden="true"
			data-paused={onScreen ? undefined : ""}
			className={cn(
				"quipu-scene pointer-events-none aspect-[2560/1440] max-sm:aspect-[1418/1300]",
				className,
			)}
		>
			<picture
				className="quipu-parallax absolute inset-0"
				style={{ "--depth": 0.6 } as React.CSSProperties}
			>
				<source
					media="(max-width: 639px)"
					type="image/avif"
					srcSet={srcSet(phone, PHONE_WIDTHS, "avif")}
					sizes="100vw"
					width={1418}
					height={1300}
				/>
				<source
					media="(max-width: 639px)"
					type="image/webp"
					srcSet={srcSet(phone, PHONE_WIDTHS, "webp")}
					sizes="100vw"
					width={1418}
					height={1300}
				/>
				<source type="image/avif" srcSet={srcSet(poster, POSTER_WIDTHS, "avif")} sizes="100vw" />
				<source type="image/webp" srcSet={srcSet(poster, POSTER_WIDTHS, "webp")} sizes="100vw" />
				<img
					src={`${BASE}/${poster}-1280.png`}
					width={2560}
					height={1440}
					alt=""
					fetchPriority={priority ? "high" : undefined}
					loading={priority ? "eager" : "lazy"}
					decoding="async"
					className={cn(
						"quipu-sway size-full transition-opacity duration-500",
						layered && layersLoaded >= 2 && "opacity-0",
					)}
				/>
			</picture>
			{layered ? (
				<>
					<Layer
						variant={variant}
						name="shadows"
						depth={0.3}
						onLoad={() => setLayersLoaded((n) => n + 1)}
					/>
					<Layer
						variant={variant}
						name="back"
						depth={0.6}
						onLoad={() => setLayersLoaded((n) => n + 1)}
					/>
				</>
			) : null}
		</div>
	);
}

/** The cords closest to the camera, drawn over the content. Only with layers. */
export function QuipuFront({ variant, className }: { variant: SceneVariant; className?: string }) {
	const ref = useRef<HTMLDivElement>(null);
	const onScreen = useInView(ref, "200px");
	const layered = useMedia(LAYERED);
	return (
		<div
			ref={ref}
			aria-hidden="true"
			data-paused={onScreen ? undefined : ""}
			className={cn("quipu-scene pointer-events-none aspect-[2560/1440]", className)}
		>
			{layered ? <Layer variant={variant} name="front" depth={1} /> : null}
		</div>
	);
}
