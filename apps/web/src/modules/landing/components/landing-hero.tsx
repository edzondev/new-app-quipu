import { CheckIcon, ChevronRightIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { HERO } from "../landing-data";
import { usePointerParallax } from "../motion";
import { LandingCamera } from "./landing-camera";
import { Dot, Eyebrow, envelopeColor, SignUpButton, wrap } from "./preview-parts";

export function LandingHero() {
	const hero = useRef<HTMLElement>(null);
	usePointerParallax(hero);
	return (
		<section ref={hero} aria-labelledby="hero-title" className="landing-paper relative">
			<div className={`${wrap} relative z-10 pt-28 text-center sm:pt-34 lg:pt-38`}>
				<div className="flex justify-center">
					<Eyebrow>
						<span aria-hidden="true" className="flex gap-1">
							<Dot color={envelopeColor("needs")} />
							<Dot color={envelopeColor("wants")} />
							<Dot color={envelopeColor("savings")} />
						</span>
						{HERO.eyebrow}
					</Eyebrow>
				</div>
				<h1
					id="hero-title"
					className="mx-auto mt-6 mb-5 max-w-237 font-heading text-[clamp(44px,7.9vw,92px)] leading-[1.06] font-normal tracking-[-0.045em] text-balance text-foreground"
				>
					{HERO.title} <em className="text-primary not-italic">{HERO.titleAccent}</em>
				</h1>
				<p className="mx-auto max-w-156 text-[15px] leading-[1.7] text-muted-foreground sm:text-base sm:leading-[1.8]">
					{HERO.subtitle}
				</p>
				<ul className="mt-5 mb-7 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-medium sm:gap-x-7">
					{HERO.checks.map((check) => (
						<li key={check}>
							<CheckIcon
								aria-hidden="true"
								className="mr-1.5 inline size-3.5 text-envelope-savings"
							/>
							{check}
						</li>
					))}
				</ul>
				<div className="mx-auto flex max-w-84 flex-col gap-2.5 sm:max-w-none sm:flex-row sm:justify-center sm:gap-3">
					<SignUpButton size="xl" className="min-h-13 rounded-full px-6">
						{HERO.primary}
					</SignUpButton>
					<Button
						variant="outline"
						size="xl"
						render={<a href="#precios" />}
						className="min-h-13 rounded-full px-6"
					>
						{HERO.secondary}
						<ChevronRightIcon aria-hidden="true" />
					</Button>
				</div>
				<p className="mt-4 text-xs text-muted-foreground">{HERO.note}</p>
			</div>
			<LandingCamera />
		</section>
	);
}
