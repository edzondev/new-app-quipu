import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import { COMPARISON_COLUMNS, COMPARISON_ROWS, WHY_SECTION } from "../landing-data";
import { useInView, useMotionReady } from "../motion";
import { Eyebrow, HomePreview, wrap } from "./preview-parts";

/** The reasons that light up a part of Inicio; «Precio» only lives in the table. */
const REASONS = COMPARISON_ROWS.flatMap((row) =>
	"part" in row ? [{ ...row, part: row.part }] : [],
);
const ADVANCE_MS = 4000;

/** Tinta, with rounded corners. `ink-tokens` turns the tokens light inside it; the Inicio keeps the page theme. */
export function LandingComparison() {
	const section = useRef<HTMLElement>(null);
	const pills = useRef<HTMLDivElement>(null);
	const onScreen = useInView(section);
	const ready = useMotionReady();
	const [current, setCurrent] = useState(0);
	const [chosen, setChosen] = useState(false);
	const [paused, setPaused] = useState(false);
	const auto = ready && onScreen && !chosen && !paused;

	useEffect(() => {
		if (!auto) return;
		const timer = setInterval(
			() => setCurrent((index) => (index + 1) % REASONS.length),
			ADVANCE_MS,
		);
		return () => clearInterval(timer);
	}, [auto]);

	// The scroller follows the pill that advanced by itself, without moving the page.
	useEffect(() => {
		const scroller = pills.current;
		const pill = scroller?.children[current];
		if (!scroller || !(pill instanceof HTMLElement) || chosen) return;
		scroller.scrollTo({ left: pill.offsetLeft - 20, behavior: "smooth" });
	}, [current, chosen]);

	return (
		<section
			ref={section}
			aria-labelledby="compare-title"
			data-nav-dark=""
			className="landing-ink mx-auto w-[min(1240px,calc(100%-24px))] rounded-[32px] py-16 sm:w-[min(1240px,calc(100%-48px))] sm:rounded-[44px] sm:py-20 lg:py-24"
			onPointerEnter={() => setPaused(true)}
			onPointerLeave={() => setPaused(false)}
			onFocus={() => setPaused(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
			}}
		>
			<div className={wrap}>
				<div
					data-reveal=""
					className="ink-tokens mb-9 flex flex-col justify-between gap-5 sm:mb-12 sm:flex-row sm:items-end sm:gap-9"
				>
					<div>
						<Eyebrow index={WHY_SECTION.index}>{WHY_SECTION.eyebrow}</Eyebrow>
						<h2
							id="compare-title"
							className="mt-3 font-heading text-[40px] leading-[1.06] font-normal tracking-[-0.045em] text-foreground lg:text-[56px]"
						>
							{WHY_SECTION.title}
						</h2>
					</div>
					<p className="max-w-72 text-sm leading-[1.8] text-muted-foreground">{WHY_SECTION.text}</p>
				</div>

				<div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
					<div
						ref={pills}
						role="group"
						aria-label={WHY_SECTION.pillsLabel}
						className="ink-tokens relative -mx-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
					>
						{REASONS.map((reason, index) => {
							const on = index === current;
							return (
								<button
									key={reason.part}
									type="button"
									aria-pressed={on}
									onClick={() => {
										setCurrent(index);
										setChosen(true);
									}}
									className={cn(
										"relative min-h-12 shrink-0 snap-start overflow-hidden rounded-full border px-5 text-left text-sm font-semibold transition-[background-color,border-color,color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-(--landing-ink) lg:min-h-14 lg:rounded-2xl lg:text-base",
										on
											? "border-primary bg-primary text-primary-foreground"
											: "border-input text-muted-foreground hover:border-muted-foreground hover:text-foreground",
									)}
								>
									{reason.criterion}
									{on && auto ? (
										<span
											key={current}
											aria-hidden="true"
											className="pill-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary-foreground/45"
										/>
									) : null}
								</button>
							);
						})}
					</div>
					<div data-reveal="" className="min-w-0">
						<HomePreview highlight={REASONS[current]?.part} className="mx-auto max-w-180" />
					</div>
				</div>

				<div data-reveal="" className="ink-tokens mt-14 sm:mt-18">
					<table className="block w-full text-[13px] leading-normal sm:table">
						<caption className="sr-only">{WHY_SECTION.caption}</caption>
						<thead className="sr-only sm:not-sr-only sm:table-header-group">
							<tr>
								<th
									scope="col"
									className="py-4 pr-4 text-left text-xs font-medium text-muted-foreground"
								>
									{WHY_SECTION.corner}
								</th>
								{COMPARISON_COLUMNS.map((column, index) => (
									<th
										key={column}
										scope="col"
										className={cn(
											"px-4 py-4 text-left text-xs font-medium",
											index === 0
												? "rounded-t-2xl bg-accent text-base font-semibold text-foreground"
												: "text-muted-foreground",
										)}
									>
										{column}
									</th>
								))}
							</tr>
						</thead>
						<tbody className="grid sm:table-row-group">
							{COMPARISON_ROWS.map((row, rowIndex) => {
								const last = rowIndex === COMPARISON_ROWS.length - 1;
								return (
									<tr
										key={row.criterion}
										className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-x-1.5 gap-y-2 border-t border-border py-4 sm:table-row sm:border-0"
									>
										<th
											scope="row"
											className={cn(
												"col-span-full pb-1 text-left text-xs font-medium text-foreground sm:w-2/5 sm:py-4 sm:pr-4 sm:text-[13px]",
												!last && "sm:border-b sm:border-border",
											)}
										>
											{row.criterion}
										</th>
										{row.values.map((value, index) => (
											<td
												key={COMPARISON_COLUMNS[index]}
												className={cn(
													"min-w-0 rounded-lg p-2 text-xs leading-[1.6] wrap-break-word sm:px-4 sm:py-4",
													index === 0
														? "bg-accent font-semibold text-foreground"
														: "text-muted-foreground",
													!last && "sm:border-b sm:border-border",
													index === 0 && last ? "sm:rounded-b-2xl" : "sm:rounded-none",
												)}
											>
												<span
													aria-hidden="true"
													className={cn(
														"mb-1 block text-xs font-bold sm:hidden",
														index === 0 ? "text-foreground" : "text-muted-foreground",
													)}
												>
													{COMPARISON_COLUMNS[index]}
												</span>
												{value}
											</td>
										))}
									</tr>
								);
							})}
						</tbody>
					</table>
					<p className="mt-4 text-xs leading-[1.8] text-muted-foreground">{WHY_SECTION.note}</p>
				</div>
			</div>
		</section>
	);
}
