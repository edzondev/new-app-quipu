import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { COUPLES, HOME } from "../landing-data";
import { useInView, useMotionReady } from "../motion";
import { Eyebrow, INK, Label, MiniRow, Money, wrap } from "./preview-parts";

/** A pointer with a name, like the ones of a shared document. */
function Cursor({ name, className }: { name: string; className: string }) {
	return (
		<span className={cn("couple-cursor absolute z-10 flex items-start", className)}>
			<svg viewBox="0 0 16 20" className="size-4 drop-shadow-sm" aria-hidden="true">
				<path
					d="M1 1l13 8.2-6 1.2-3 6.6z"
					fill="currentColor"
					stroke="var(--background)"
					strokeWidth="1.5"
				/>
			</svg>
			<span className="mt-3 -ml-1 rounded-full bg-current px-2 py-0.5 text-[11px] font-semibold">
				<span className="text-background">{name}</span>
			</span>
		</span>
	);
}

export function LandingCouples() {
	const mockup = useRef<HTMLDivElement>(null);
	const onScreen = useInView(mockup, "0px 0px -25% 0px");
	const playing = useMotionReady() && onScreen;
	const [ana, mine] = COUPLES.rows;

	return (
		<section
			id="parejas"
			aria-labelledby="couple-title"
			className={`${wrap} py-24 sm:py-32 lg:py-44`}
		>
			<div className="grid items-center gap-10 md:grid-cols-[0.88fr_1.12fr] md:gap-10 lg:gap-17">
				<div data-reveal="">
					<Eyebrow index={COUPLES.index}>{COUPLES.eyebrow}</Eyebrow>
					<h2
						id="couple-title"
						className="mt-4 mb-5 font-heading text-[41px] leading-[1.06] font-normal tracking-[-0.045em] text-foreground sm:text-[clamp(38px,4.2vw,56px)]"
					>
						{COUPLES.title[0]}
						<br />
						{COUPLES.title[1]}
					</h2>
					{COUPLES.paragraphs.map((paragraph) => (
						<p
							key={paragraph}
							className="mt-3.5 max-w-88 text-sm leading-[1.85] text-muted-foreground first-of-type:mt-0"
						>
							{paragraph}
						</p>
					))}
					<p className="mt-6 inline-flex rounded-full border border-input px-3 py-1.5 text-xs font-semibold text-primary">
						{COUPLES.plusPill}
					</p>
					<div className="mt-4">
						<Button
							size="xl"
							render={<a href="#precios" />}
							className={cn(INK, "min-h-12 rounded-full px-5")}
						>
							{COUPLES.plusButton}
							<ChevronRightIcon aria-hidden="true" />
						</Button>
					</div>
				</div>
				<div
					data-reveal=""
					className="rounded-[28px] bg-muted px-3.5 py-6 sm:rounded-[36px] sm:px-7 sm:py-9"
				>
					<div
						ref={mockup}
						role="img"
						aria-label={COUPLES.label}
						data-play={playing ? "" : undefined}
						className="couple relative rotate-1 rounded-[18px] border border-border bg-background p-5 text-foreground shadow-2xl shadow-foreground/10 sm:p-6"
					>
						<div aria-hidden="true">
							<Cursor
								name={COUPLES.cursors.partner}
								className="couple-cursor-partner text-primary"
							/>
							<Cursor
								name={COUPLES.cursors.me}
								className="couple-cursor-me text-envelope-savings"
							/>
							<div className="flex items-center justify-between gap-2.5">
								<span className="flex gap-1 rounded-full bg-muted p-1 text-xs text-muted-foreground">
									<span className="px-2 py-1.5">{HOME.spaces[0]}</span>
									<b className="rounded-full bg-background px-2 py-1.5 font-semibold text-foreground">
										{COUPLES.space}
									</b>
								</span>
								<span className="flex">
									<span className="grid size-8 place-items-center rounded-full border-[3px] border-background bg-envelope-savings/15 text-xs font-bold text-envelope-savings">
										{COUPLES.avatars.me}
									</span>
									<span className="-ml-2 grid size-8 place-items-center rounded-full border-[3px] border-background bg-primary/15 text-xs font-bold text-primary">
										{COUPLES.avatars.partner}
									</span>
								</span>
							</div>
							<p className="mt-5 font-heading text-[26px] font-normal tracking-tight">
								{COUPLES.space}
							</p>
							<p className="mt-1 text-xs text-muted-foreground">{COUPLES.line}</p>
							<Label className="mt-5">{COUPLES.todayLabel}</Label>
							<Money cents={COUPLES.todayCents} className="text-[60px] sm:text-[63px]" />
							<div className="couple-row couple-row-partner">
								{ana ? <MiniRow row={ana} signed /> : null}
							</div>
							<div className="couple-row couple-row-me">
								{mine ? <MiniRow row={mine} signed /> : null}
							</div>
							<p className="mt-4 rounded-[10px] bg-muted p-3 text-xs leading-[1.7] text-muted-foreground">
								{COUPLES.note[0]}
								<br />
								{COUPLES.note[1]}
							</p>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
