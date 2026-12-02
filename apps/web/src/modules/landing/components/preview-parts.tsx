import { formatCents } from "@quipu/backend/shared/budget";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import type { Ref } from "react";
import { QuipuMark } from "#/components/quipu-mark";
import { Button } from "#/components/ui/button";
import {
	type EnvelopeKey,
	ENVELOPES,
	GOAL,
	HOME,
	type HomePart,
	type SampleEnvelope,
	type SampleRow,
} from "../landing-data";
import { useCountTo } from "../motion";

export const wrap =
	"mx-auto w-[min(1120px,calc(100%-40px))] sm:w-[min(1120px,calc(100%-64px))] xl:w-[min(1120px,calc(100%-96px))]";

/** Ink buttons take you somewhere and carry ›; clay is for buttons that do something. */
export const INK =
	"border-foreground bg-foreground text-background shadow-foreground/16 hover:bg-foreground/88 data-pressed:bg-foreground/88";

/** "S/ 1,240.50", with "− " or "+ " in front for movements. */
export function money(cents: number, signed = false): string {
	const sign = signed ? (cents < 0 ? "− " : "+ ") : "";
	return `${sign}S/ ${formatCents(Math.abs(cents))}`;
}

export const envelopeColor = (envelope: EnvelopeKey) => `var(--envelope-${envelope})`;

/** Same rounding as the bars of Inicio. */
function fillPercent(cents: number, totalCents: number) {
	return Math.min(100, Math.max(0, Math.round((cents / totalCents) * 100)));
}

type SignUpButtonProps = Omit<React.ComponentProps<typeof Button>, "render">;

/** Every call to action on the landing goes to the sign-in form. */
export function SignUpButton({ children, className, ...props }: SignUpButtonProps) {
	return (
		<Button render={<Link to="/sign-in" />} className={cn(INK, className)} {...props}>
			{children}
			<ChevronRightIcon aria-hidden="true" />
		</Button>
	);
}

export function Brand() {
	return (
		<span className="inline-flex min-h-11 items-center gap-2.5 font-heading text-[28px] font-medium tracking-tight text-foreground">
			<QuipuMark className="h-[27px] w-[30px]" />
			Quipu
		</span>
	);
}

export function Eyebrow({ index, children }: { index?: string; children: React.ReactNode }) {
	return (
		<p className="flex items-center gap-2.5 text-xs font-bold tracking-[0.15em] text-muted-foreground uppercase">
			{index ? <span className="font-mono font-normal text-primary">{index}</span> : null}
			{children}
		</p>
	);
}

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
	return (
		<p
			className={cn(
				"text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase",
				className,
			)}
		>
			{children}
		</p>
	);
}

/**
 * An amount with the soles big and the cents small. It counts when `cents` changes; `reserve`
 * keeps the width of the widest value it will show, so counting never moves what is around it.
 */
export function Money({
	cents,
	reserve = cents,
	className,
}: {
	cents: number;
	reserve?: number;
	className?: string;
}) {
	const [soles, decimals] = formatCents(useCountTo(cents)).split(".");
	return (
		<p
			className={cn(
				"my-2 flex items-start gap-1 font-mono leading-tight tracking-tighter whitespace-nowrap text-foreground tabular-nums",
				className ?? "text-7xl",
			)}
		>
			<span className="mt-[0.14em] text-[0.3em] tracking-normal text-muted-foreground">S/</span>
			<span className="grid justify-items-end">
				<span aria-hidden="true" className="invisible col-start-1 row-start-1">
					{formatCents(reserve).split(".")[0]}
				</span>
				<span className="col-start-1 row-start-1">{soles}</span>
			</span>
			<span className="mt-[0.12em] text-[0.4em] text-muted-foreground">.{decimals}</span>
		</p>
	);
}

export function Dot({ color, className }: { color: string; className?: string }) {
	return (
		<i
			aria-hidden="true"
			className={cn("inline-block size-[7px] flex-none rounded-full", className)}
			style={{ background: color }}
		/>
	);
}

/** A bar that fills from the left with transform, so filling never moves the layout. */
export function Bar({
	percent,
	color,
	className,
}: {
	percent: number;
	color: string;
	className?: string;
}) {
	return (
		<div className={cn("h-1 overflow-hidden rounded-full bg-muted", className)}>
			<i
				className="block h-full origin-left rounded-full transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
				style={{ transform: `scaleX(${percent / 100})`, background: color }}
			/>
		</div>
	);
}

/** `filled` false paints the envelope empty, for the moments before it fills. */
export function EnvelopeRow({
	envelope,
	filled = true,
}: {
	envelope: SampleEnvelope;
	filled?: boolean;
}) {
	return (
		<div className="border-b border-border py-2.5 last:border-b-0">
			<div className="flex items-center justify-between gap-2.5 text-xs">
				<span className="flex items-center gap-2">
					<Dot color={envelopeColor(envelope.key)} />
					{envelope.name}
				</span>
				<span className="font-mono text-xs whitespace-nowrap tabular-nums">
					{money(envelope.cents)}{" "}
					<small className="font-sans text-xs text-muted-foreground max-sm:hidden">
						de {money(envelope.assignedCents)}
					</small>
				</span>
			</div>
			<Bar
				className="mt-2"
				percent={filled ? fillPercent(envelope.cents, envelope.assignedCents) : 0}
				color={envelopeColor(envelope.key)}
			/>
		</div>
	);
}

export function MiniRow({
	row,
	signed = false,
	className,
}: {
	row: SampleRow;
	signed?: boolean;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0",
				className,
			)}
		>
			<div className="flex min-w-0 items-center gap-2.5 text-xs">
				<Dot color={row.soon ? "var(--warning)" : envelopeColor(row.envelope)} />
				<div className="min-w-0">
					{row.name}
					<small className="block truncate text-xs text-muted-foreground">{row.detail}</small>
				</div>
			</div>
			<div className="shrink-0 font-mono text-xs whitespace-nowrap tabular-nums">
				{row.action ? (
					<span className="mr-2.5 rounded-full border border-input px-2 py-1 font-sans text-xs font-medium">
						{row.action}
					</span>
				) : null}
				{money(row.cents, signed)}
			</div>
		</div>
	);
}

/** The goal of the sample month, drawn like a card of Ahorros. */
export function GoalPreview() {
	const percent = fillPercent(GOAL.savedCents, GOAL.targetCents);
	return (
		<div>
			<p className="flex items-center gap-2 text-sm font-semibold">
				<Dot color={envelopeColor("savings")} />
				{GOAL.name}
			</p>
			<p className="mt-2 font-mono text-2xl tracking-tight tabular-nums">
				{money(GOAL.savedCents)}
			</p>
			<p className="text-xs text-muted-foreground tabular-nums">
				de {money(GOAL.targetCents)} · {percent}%
			</p>
			<Bar className="mt-2.5" percent={percent} color={envelopeColor("savings")} />
		</div>
	);
}

type Highlight = HomePart | null | undefined;
const FADE = "transition-[opacity,box-shadow,background-color] duration-200";

/** A leaf of the sample Inicio goes dim while another part is lit. Containers never dim. */
function dim(highlight: Highlight, ...parts: HomePart[]) {
	return cn(FADE, highlight && !parts.includes(highlight) && "opacity-35");
}

/** The ring in clay around the part being lit; the caller rounds the corners. */
function ring(highlight: Highlight, part: HomePart) {
	return cn(
		FADE,
		highlight === part && "bg-primary/6 ring-2 ring-primary ring-offset-4 ring-offset-background",
	);
}

type HomePreviewProps = {
	/** The part that «Por qué Quipu» lights up in clay. */
	highlight?: HomePart | null;
	/** The block of «Puedes gastar hoy», which the camera zooms into. */
	todayRef?: Ref<HTMLDivElement>;
	className?: string;
};

/** The sample Inicio of Miguel, drawn in HTML. */
export function HomePreview({ highlight, todayRef, className }: HomePreviewProps) {
	const [soon, ...later] = HOME.commitments;
	return (
		<div
			role="img"
			aria-label={HOME.label}
			className={cn(
				"overflow-hidden rounded-xl border border-input bg-background text-left text-foreground shadow-2xl shadow-foreground/10 sm:rounded-[15px]",
				className,
			)}
		>
			<div
				aria-hidden="true"
				className="flex h-7 items-center justify-center border-b border-border bg-muted text-xs text-muted-foreground sm:h-9"
			>
				{HOME.address}
			</div>
			<div
				aria-hidden="true"
				className="flex h-14.5 items-center justify-between gap-2.5 border-b border-border px-4 sm:h-17 sm:px-6"
			>
				<span className="origin-left scale-75">
					<Brand />
				</span>
				<span className="hidden gap-4 text-xs text-muted-foreground lg:flex">
					{HOME.tabs.map((tab, index) => (
						<span key={tab} className={index === 0 ? "font-bold text-foreground" : undefined}>
							{tab}
						</span>
					))}
				</span>
				<span className="flex items-center gap-2">
					<span className="rounded-full bg-foreground px-3 py-2 text-xs font-semibold text-background sm:px-3.5">
						{HOME.register}
					</span>
					<span className="grid size-7 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
						{HOME.avatar}
					</span>
				</span>
			</div>
			<div aria-hidden="true" className="p-5 sm:p-7 lg:px-10">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div className={dim(highlight)}>
						<p className="font-heading text-[27px] font-normal tracking-tight sm:text-3xl">
							{HOME.greeting}
						</p>
						<p className="mt-1 text-xs text-muted-foreground">{HOME.cycle}</p>
					</div>
					<span
						className={cn(
							"flex gap-1 rounded-full bg-muted p-1 text-xs text-muted-foreground",
							dim(highlight, "spaces"),
							ring(highlight, "spaces"),
						)}
					>
						<b className="rounded-full bg-background px-2.5 py-1.5 font-semibold text-foreground">
							{HOME.spaces[0]}
						</b>
						<span className="px-2.5 py-1.5">{HOME.spaces[1]}</span>
					</span>
				</div>
				<div className="mt-6 grid gap-6 sm:mt-7 md:grid-cols-2 md:gap-12">
					<div
						ref={todayRef}
						className={cn("-m-3 rounded-xl p-3", dim(highlight, "today"), ring(highlight, "today"))}
					>
						<Label>{HOME.todayLabel}</Label>
						<Money cents={HOME.todayCents} className="text-[76px] sm:text-[88px]" />
						<p className="max-w-60 text-xs text-muted-foreground">{HOME.todayNote}</p>
					</div>
					<div className={dim(highlight)}>
						<Label>{HOME.envelopesLabel}</Label>
						{ENVELOPES.map((envelope) => (
							<EnvelopeRow key={envelope.key} envelope={envelope} />
						))}
					</div>
				</div>
				<div className="mt-6 grid gap-6 border-t border-border pt-5 md:grid-cols-2 md:gap-12">
					<div className={cn("-m-3 rounded-xl p-3", ring(highlight, "commitments"))}>
						<Label className={dim(highlight, "commitments")}>{HOME.commitmentsLabel}</Label>
						<MiniRow
							row={soon}
							className={cn(
								"-mx-2 rounded-lg px-2",
								dim(highlight, "commitments", "soon"),
								ring(highlight, "soon"),
							)}
						/>
						{later.map((row, index) => (
							<MiniRow
								key={row.name}
								row={row}
								className={cn(index === 1 && "max-sm:hidden", dim(highlight, "commitments"))}
							/>
						))}
					</div>
					<div className={cn("max-md:hidden", dim(highlight))}>
						<Label>{HOME.movementsLabel}</Label>
						{HOME.movements.map((row) => (
							<MiniRow key={row.name} row={row} signed />
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
