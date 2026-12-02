import { useRef } from "react";
import { LandingComparison } from "./components/landing-comparison";
import { LandingCouples } from "./components/landing-couples";
import { LandingFaq } from "./components/landing-faq";
import { LandingFinal } from "./components/landing-final";
import { LandingFooter } from "./components/landing-footer";
import { LandingHero } from "./components/landing-hero";
import { LandingNav } from "./components/landing-nav";
import { LandingPricing } from "./components/landing-pricing";
import { LandingSteps } from "./components/landing-steps";
import { NAV } from "./landing-data";
import { useReveal } from "./motion";

export function LandingPage() {
	const root = useRef<HTMLDivElement>(null);
	useReveal(root);
	return (
		<div ref={root} className="landing">
			<a
				href="#contenido"
				className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-5 focus:z-50 focus:rounded-full focus:bg-foreground focus:px-5 focus:py-3 focus:text-background"
			>
				{NAV.skip}
			</a>
			<LandingNav />
			<main id="contenido">
				<LandingHero />
				<LandingSteps />
				<LandingComparison />
				<LandingCouples />
				<LandingPricing />
				<LandingFaq />
				<LandingFinal />
			</main>
			<LandingFooter />
		</div>
	);
}
