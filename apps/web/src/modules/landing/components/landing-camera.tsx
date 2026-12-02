import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import { CAMERA, CELULAR, ENVELOPES, EXPENSE, HOME, INCOME } from "../landing-data";
import { useScrollCamera, useScrollProgress } from "../motion";
import {
	EnvelopeRow,
	envelopeColor,
	GoalPreview,
	HomePreview,
	Label,
	MiniRow,
	Money,
	money,
} from "./preview-parts";
import { QuipuFront, QuipuScene } from "./quipu-scene";

/**
 * Where each moment of the build starts, in scroll progress of the pinned stage: the salary
 * comes in, the three cords split, the envelopes fill, Celular is reserved and the number counts.
 * The zoom in ends at 0.2 and the pull back starts at 0.74 (landing.css).
 */
const PHASES = [0.26, 0.34, 0.42, 0.52, 0.6];
/** Without the camera (less motion, no scroll timelines, before hydration) the build is complete. */
const COMPLETE = PHASES.length;
/** Fraction of the screen width that «Puedes gastar hoy» fills at the end of the zoom. */
const ZOOM_FILL = { narrow: 0.94, wide: 0.7 };

const phaseAt = (progress: number) => PHASES.filter((start) => progress >= start).length;

/** The cards around the number once the camera pulls back: where they come from and when. */
const BOARD = [
	{ slot: "a", from: "-48px", start: 80 },
	{ slot: "c", from: "48px", start: 82 },
	{ slot: "b", from: "-48px", start: 84 },
	{ slot: "d", from: "48px", start: 86 },
] as const;

function BoardCard({ slot }: { slot: (typeof BOARD)[number]["slot"] }) {
	switch (slot) {
		case "a":
			return (
				<>
					<Label>{HOME.movementsLabel}</Label>
					<MiniRow row={EXPENSE} signed />
				</>
			);
		case "b":
			return (
				<>
					<Label>{HOME.envelopesLabel}</Label>
					{ENVELOPES.map((envelope) => (
						<EnvelopeRow key={envelope.key} envelope={envelope} />
					))}
				</>
			);
		case "c":
			return (
				<>
					<Label>{HOME.commitmentsLabel}</Label>
					<MiniRow row={CELULAR} />
				</>
			);
		case "d":
			return (
				<>
					<Label className="mb-3">{HOME.goalsLabel}</Label>
					<GoalPreview />
				</>
			);
	}
}

/** Measures how far and how much the camera must move so «Puedes gastar hoy» fills the screen. */
function useZoomTarget(
	stage: React.RefObject<HTMLDivElement | null>,
	home: React.RefObject<HTMLDivElement | null>,
	today: React.RefObject<HTMLDivElement | null>,
) {
	useEffect(() => {
		const stageElement = stage.current;
		const homeElement = home.current;
		const todayElement = today.current;
		if (!stageElement || !homeElement || !todayElement) return;
		const measure = () => {
			// offsetLeft and offsetTop ignore transforms, so this works at any point of the zoom.
			const x = todayElement.offsetLeft + todayElement.offsetWidth / 2;
			const y = todayElement.offsetTop + todayElement.offsetHeight / 2;
			const width = stageElement.clientWidth;
			const fill = width < 640 ? ZOOM_FILL.narrow : ZOOM_FILL.wide;
			const style = homeElement.style;
			style.setProperty("transform-origin", `${x}px ${y}px`);
			style.setProperty("--tx", `${width / 2 - (homeElement.offsetLeft + x)}px`);
			style.setProperty("--ty", `${stageElement.clientHeight / 2 - (homeElement.offsetTop + y)}px`);
			style.setProperty("--zoom", String((width * fill) / todayElement.offsetWidth));
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(stageElement);
		return () => observer.disconnect();
	}, [stage, home, today]);
}

/** One block of the build: it comes in at its phase and leaves with the exit curve. */
function Step({
	at,
	phase,
	delay = 0,
	className,
	children,
}: {
	at: number;
	phase: number;
	delay?: number;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div
			data-step=""
			data-shown={phase >= at ? "" : undefined}
			className={className}
			style={{ "--delay": `${delay}ms` } as React.CSSProperties}
		>
			{children}
		</div>
	);
}

/** The three cords that leave the salary for each envelope; they grow downward. */
function SplitCords({ phase }: { phase: number }) {
	const ends = [16.7, 50, 83.3];
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 100 100"
			preserveAspectRatio="none"
			className="pointer-events-none absolute inset-0 size-full overflow-visible"
		>
			{ENVELOPES.map((envelope, index) => (
				<path
					key={envelope.key}
					data-cord=""
					data-shown={phase >= 2 ? "" : undefined}
					style={{ "--delay": `${index * 60}ms` } as React.CSSProperties}
					d={`M50 0 C50 40 ${ends[index]} 55 ${ends[index]} 100`}
					fill="none"
					stroke={envelopeColor(envelope.key)}
					strokeWidth="5"
					strokeLinecap="round"
					vectorEffect="non-scaling-stroke"
				/>
			))}
		</svg>
	);
}

/** Zoom into «Puedes gastar hoy», build the number piece by piece, then pull back to a board. */
export function LandingCamera() {
	const camera = useRef<HTMLDivElement>(null);
	const stage = useRef<HTMLDivElement>(null);
	const home = useRef<HTMLDivElement>(null);
	const today = useRef<HTMLDivElement>(null);
	const active = useScrollCamera();
	const [tracked, setPhase] = useState(COMPLETE);
	useScrollProgress(camera, (progress) => setPhase(phaseAt(progress)), active);
	useZoomTarget(stage, home, today);
	const phase = active ? tracked : COMPLETE;

	const card =
		"cam-card rounded-2xl border border-border bg-background p-4 shadow-xl shadow-foreground/8 sm:p-5";

	return (
		<div ref={camera} className="cam">
			<div ref={stage} className="cam-stage">
				<div className="cam-scene">
					<QuipuScene variant="morning" priority />
				</div>
				<div ref={home} className="cam-home">
					<div className="cam-rise">
						<HomePreview todayRef={today} />
					</div>
				</div>
				<div className="cam-front">
					<QuipuFront variant="morning" />
				</div>

				<div role="img" aria-label={CAMERA.buildLabel} className="cam-build">
					<div aria-hidden="true" className="cam-build-inner">
						<div className="cam-extra flex justify-center">
							<Step at={1} phase={phase}>
								<p className="inline-flex items-center gap-3 rounded-full border border-border bg-background px-4 py-2.5 text-sm shadow-lg shadow-foreground/6 sm:px-5 sm:text-base">
									<span className="font-semibold">{INCOME.name}</span>
									<span className="font-mono tabular-nums">{money(INCOME.cents, true)}</span>
								</p>
							</Step>
						</div>
						<div className="relative">
							<div className="cam-extra absolute inset-x-[8%] -top-3 bottom-[-1.5rem] sm:inset-x-[12%]">
								<SplitCords phase={phase} />
							</div>
							<div className="cam-number relative mx-auto w-fit rounded-3xl bg-background px-5 py-3 text-center sm:px-8">
								<Label>{HOME.todayLabel}</Label>
								<Money
									cents={phase >= 5 ? HOME.todayCents : 0}
									reserve={HOME.todayCents}
									className={cn(
										"justify-center text-[clamp(64px,19vw,180px)] transition-colors duration-500",
										phase < 5 && "text-muted-foreground/50",
									)}
								/>
							</div>
						</div>
						<div className="cam-extra mx-auto grid w-full max-w-240 gap-x-4 sm:grid-cols-3 sm:gap-x-6">
							{ENVELOPES.map((envelope, index) => (
								<Step
									key={envelope.key}
									at={3}
									phase={phase}
									delay={index * 50}
									className="rounded-2xl border border-border bg-background px-4 py-1 shadow-lg shadow-foreground/6 max-sm:mb-2"
								>
									<EnvelopeRow envelope={envelope} filled={phase >= 3} />
								</Step>
							))}
						</div>
						<div className="cam-extra mx-auto w-full max-w-240">
							<Step
								at={4}
								phase={phase}
								className="rounded-2xl border border-border bg-background px-4 shadow-lg shadow-foreground/6 sm:w-[calc((100%-3rem)/3)]"
							>
								<MiniRow row={CELULAR} />
							</Step>
						</div>
					</div>
				</div>

				<div role="img" aria-label={CAMERA.boardLabel} className="cam-board">
					<div aria-hidden="true" className="cam-board-grid">
						{BOARD.map(({ slot, from, start }) => (
							<div
								key={slot}
								className={cn(card, `cam-board-${slot}`)}
								style={
									{
										"--from": from,
										"--start": `${start}%`,
										"--end": `${start + 10}%`,
									} as React.CSSProperties
								}
							>
								<BoardCard slot={slot} />
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
