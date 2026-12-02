import { formatCents } from "@quipu/backend/shared/budget";
import { cn } from "cn";
import { useRef, useState } from "react";
import {
	CELULAR,
	ENVELOPES,
	EXPENSE,
	HOME,
	INCOME,
	REGISTER,
	SPLIT,
	STEPS,
	STEPS_SECTION,
} from "../landing-data";
import { useInView, useMedia, useMotionReady, useScrollProgress } from "../motion";
import {
	Bar,
	Dot,
	Eyebrow,
	envelopeColor,
	Label,
	MiniRow,
	Money,
	money,
	wrap,
} from "./preview-parts";

/** Wide screens that allow motion pin the section and change one mockup as it scrolls. */
const PINNED = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

const frame =
	"w-full max-w-90 rounded-[20px] border border-border bg-background p-5 text-left text-foreground shadow-2xl shadow-foreground/10 sm:p-6";

/** S/ 25.00 and «Mercado» are typed, Necesidades is chosen and «Guardar» is pressed. */
function RegisterMockup({ playing }: { playing: boolean }) {
	return (
		<div className={frame} data-play={playing ? "" : undefined}>
			<div className="mb-4 flex gap-4 text-xs text-muted-foreground">
				<b className="border-b-2 border-primary pb-1.5 text-foreground">{REGISTER.tabs[0]}</b>
				<span>{REGISTER.tabs[1]}</span>
			</div>
			<Label>{REGISTER.amountLabel}</Label>
			<p className="my-2 font-mono text-4xl tracking-tight text-foreground tabular-nums">
				<span className="text-muted-foreground">S/ </span>
				<span className="type-amount inline-block">{formatCents(-EXPENSE.cents)}</span>
				<span className="type-caret" />
			</p>
			<div className="mb-4 flex justify-between gap-3 border-b border-border pb-2 text-sm">
				<span className="type-note inline-block">{EXPENSE.name}</span>
				<span className="text-muted-foreground">{REGISTER.when}</span>
			</div>
			<div className="flex items-center justify-between gap-3">
				<span className="type-chip inline-flex min-h-9 items-center gap-1.5 rounded-full border border-foreground bg-foreground px-3 text-xs font-medium text-background">
					<Dot color={envelopeColor("needs")} />
					{ENVELOPES[0]?.name}
				</span>
				<span className="type-save inline-flex min-h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
					{REGISTER.save}
				</span>
			</div>
		</div>
	);
}

/** The salary goes 50 · 30 · 20; the bars fill and the amounts count. */
function SplitMockup({ playing, still }: { playing: boolean; still: boolean }) {
	const shown = still || playing;
	return (
		<div className={frame}>
			<Label>{REGISTER.splitLabel}</Label>
			<p className="mt-3 flex items-baseline justify-between gap-3 text-sm">
				<span className="font-semibold">{INCOME.name}</span>
				<span className="font-mono tabular-nums">{money(INCOME.cents, true)}</span>
			</p>
			<div className="mt-2">
				{ENVELOPES.map((envelope) => (
					<div key={envelope.key} className="border-b border-border py-3 last:border-b-0">
						<div className="flex items-center justify-between gap-3 text-xs">
							<span className="flex items-center gap-2">
								<Dot color={envelopeColor(envelope.key)} />
								{envelope.name}
								<span className="font-mono text-muted-foreground tabular-nums">
									{SPLIT[envelope.key]} %
								</span>
							</span>
							<Money
								cents={shown ? envelope.assignedCents : 0}
								reserve={envelope.assignedCents}
								className="my-0 text-sm tracking-normal"
							/>
						</div>
						<Bar
							className="mt-2"
							percent={shown ? SPLIT[envelope.key] : 0}
							color={envelopeColor(envelope.key)}
						/>
					</div>
				))}
			</div>
		</div>
	);
}

/** «Puedes gastar hoy» counts to S/ 68.59 and Celular, already set aside, slides in. */
function NumberMockup({ playing, still }: { playing: boolean; still: boolean }) {
	const shown = still || playing;
	return (
		<div className={frame}>
			<Label>{HOME.todayLabel}</Label>
			<Money cents={shown ? HOME.todayCents : 0} reserve={HOME.todayCents} className="text-6xl" />
			<p className="mb-2 text-xs text-muted-foreground">{HOME.todayNote}</p>
			<div
				data-step=""
				data-shown={shown ? "" : undefined}
				style={{ "--delay": "500ms" } as React.CSSProperties}
			>
				<MiniRow row={CELULAR} />
			</div>
		</div>
	);
}

function StepItem({ index, active, pinned }: { index: number; active: number; pinned: boolean }) {
	const step = STEPS[index];
	const item = useRef<HTMLLIElement>(null);
	const onScreen = useInView(item, "-20% 0px -20% 0px");
	const ready = useMotionReady();
	// Pinned, the active step plays; stacked, each step plays when it comes on screen.
	const playing = ready && (pinned ? index === active : onScreen);
	const still = !ready;
	if (!step) return null;
	return (
		<li
			ref={item}
			className="steps-item"
			data-active={!pinned || index === active ? "" : undefined}
		>
			<div role="img" aria-label={step.label} className="steps-mock">
				<div aria-hidden="true" className="flex justify-center">
					{index === 0 ? <RegisterMockup playing={playing} /> : null}
					{index === 1 ? <SplitMockup playing={playing} still={still} /> : null}
					{index === 2 ? <NumberMockup playing={playing} still={still} /> : null}
				</div>
			</div>
			<div className="steps-text">
				<span className="mb-2 block font-mono text-xs text-primary">{step.number}</span>
				<h3 className="mb-2 text-xl font-semibold tracking-tight text-foreground">{step.title}</h3>
				<p className="max-w-80 text-sm leading-[1.75] text-muted-foreground">{step.text}</p>
			</div>
		</li>
	);
}

export function LandingSteps() {
	const track = useRef<HTMLDivElement>(null);
	const pinned = useMedia(PINNED);
	const [active, setActive] = useState(0);
	useScrollProgress(
		track,
		(progress) => setActive(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length))),
		pinned,
	);

	return (
		<section id="como-funciona" aria-labelledby="steps-title" className="steps">
			<div ref={track} className="steps-track">
				<div className={cn(wrap, "steps-stage")}>
					<div className="steps-intro" data-reveal="">
						<Eyebrow index={STEPS_SECTION.index}>{STEPS_SECTION.eyebrow}</Eyebrow>
						<h2
							id="steps-title"
							className="mt-3 font-heading text-[40px] leading-[1.06] font-normal tracking-[-0.045em] text-foreground sm:text-[clamp(38px,4.2vw,56px)]"
						>
							{STEPS_SECTION.title[0]}
							<br />
							{STEPS_SECTION.title[1]}
						</h2>
						<p className="mt-4 max-w-72 text-sm leading-[1.8] text-muted-foreground">
							{STEPS_SECTION.aside[0]}
							<br />
							{STEPS_SECTION.aside[1]}
						</p>
					</div>
					<ol className="steps-list">
						{STEPS.map((step, index) => (
							<StepItem key={step.number} index={index} active={active} pinned={pinned} />
						))}
					</ol>
				</div>
			</div>
		</section>
	);
}
