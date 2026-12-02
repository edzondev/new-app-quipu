import { cn } from "cn";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "#/components/ui/segmented-control";
import { type Billing, BILLING, FREE_PLAN, PLUS_PLAN, PRICING } from "../landing-data";
import { Eyebrow, Money, money, SignUpButton, wrap } from "./preview-parts";

function Features({ items }: { items: readonly string[] }) {
	return (
		<ul className="mt-6 mb-8 grid gap-3 text-sm">
			{items.map((feature) => (
				<li key={feature} className="flex items-baseline gap-2.5">
					<CheckIcon
						aria-hidden="true"
						className="size-4 flex-none translate-y-0.5 text-envelope-savings"
					/>
					{feature}
				</li>
			))}
		</ul>
	);
}

export function LandingPricing() {
	const [billing, setBilling] = useState<Billing>("annual");
	const price = PLUS_PLAN.prices[billing];
	const other = PLUS_PLAN.prices[billing === "annual" ? "monthly" : "annual"];
	const card = "plan relative flex flex-col rounded-3xl border p-6 sm:p-7 md:p-8.5";

	return (
		<section
			id="precios"
			aria-labelledby="pricing-title"
			className={`${wrap} py-24 sm:py-32 lg:py-44`}
		>
			<div data-reveal="" className="mb-9 text-left sm:mb-12 sm:text-center">
				<div className="flex sm:justify-center">
					<Eyebrow index={PRICING.index}>{PRICING.eyebrow}</Eyebrow>
				</div>
				<h2
					id="pricing-title"
					className="mt-3.5 mb-4 font-heading text-[41px] leading-[1.06] font-normal tracking-[-0.045em] text-foreground sm:text-[clamp(38px,4.2vw,56px)]"
				>
					{PRICING.title[0]}
					<br />
					{PRICING.title[1]}
				</h2>
				<p className="text-sm text-muted-foreground">{PRICING.subtitle}</p>
				<SegmentedControl
					role="group"
					aria-label={PRICING.billingLabel}
					className="billing mt-7 rounded-full p-1 sm:mx-auto"
				>
					{BILLING.map((option) => {
						const on = option.value === billing;
						return (
							<SegmentedControlItem
								key={option.value}
								aria-pressed={on}
								data-pressed={on ? "" : undefined}
								onClick={() => setBilling(option.value)}
								className="min-h-11 rounded-full px-5 text-sm data-pressed:text-primary-foreground"
							>
								{option.label}
							</SegmentedControlItem>
						);
					})}
				</SegmentedControl>
			</div>
			<div className="mx-auto grid max-w-222 items-stretch gap-4.5 md:grid-cols-[1fr_1.12fr] md:gap-5">
				<article data-reveal="" className={cn(card, "border-input bg-background")}>
					<h3 className="text-[22px] font-semibold tracking-tight">{FREE_PLAN.name}</h3>
					<p className="mt-1 text-xs text-muted-foreground">{FREE_PLAN.sub}</p>
					<p className="mt-6 flex items-baseline gap-2 font-mono text-[46px] leading-tight tracking-tight">
						{FREE_PLAN.price}
						<small className="font-sans text-xs tracking-normal text-muted-foreground">
							{FREE_PLAN.priceNote}
						</small>
					</p>
					<p className="mt-2 min-h-5.5 text-xs text-muted-foreground">{FREE_PLAN.line}</p>
					<Features items={FREE_PLAN.features} />
					<SignUpButton size="xl" className="mt-auto min-h-13 w-full rounded-full">
						{FREE_PLAN.cta}
					</SignUpButton>
					<p className="mt-3 text-center text-xs text-muted-foreground">{FREE_PLAN.foot}</p>
				</article>
				<article
					data-reveal=""
					style={{ "--delay": "60ms" } as React.CSSProperties}
					className={cn(card, "landing-ink ink-tokens border-transparent")}
				>
					<span className="mb-3 inline-flex self-start rounded-full bg-primary px-2.5 py-1 text-xs font-bold tracking-[0.04em] text-primary-foreground">
						{PLUS_PLAN.badge}
					</span>
					<div className="flex items-center justify-between">
						<h3 className="text-[22px] font-semibold tracking-tight">{PLUS_PLAN.name}</h3>
						<PlusIcon aria-hidden="true" className="size-6 text-primary" />
					</div>
					<p className="mt-1 text-xs text-muted-foreground">{PLUS_PLAN.sub}</p>
					<div className="mt-6 flex items-baseline gap-2">
						<Money cents={price.cents} className="my-0 text-[46px] tracking-tight" />
						<small className="text-xs text-muted-foreground">{price.note}</small>
					</div>
					<p className="mt-2 min-h-5.5 text-xs text-muted-foreground">
						o {money(other.cents)} {other.note}
					</p>
					<Features items={PLUS_PLAN.features} />
					<SignUpButton size="xl" className="mt-auto min-h-13 w-full rounded-full">
						{PLUS_PLAN.cta}
					</SignUpButton>
				</article>
			</div>
		</section>
	);
}
