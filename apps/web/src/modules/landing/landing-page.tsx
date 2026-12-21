import { useEffect, useRef } from "react";
import { Compare } from "./compare";
import { Couples } from "./couples";
import { Faq } from "./faq";
import { Final } from "./final";
import { Footer } from "./footer";
import { Header } from "./header";
import { Hero } from "./hero";
import { HowItWorks } from "./how-it-works";
import { Manifesto } from "./manifesto";
import { Pricing } from "./pricing";

export function LandingPage() {
	const ref = useRef<HTMLDivElement>(null);

	// Each `.reveal` gets `on` the first time it enters the screen, which starts its CSS animation.
	// One observer for the whole page keeps the sections as plain markup.
	useEffect(() => {
		const els = ref.current?.querySelectorAll(".reveal");
		if (!els) return;
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add("on");
					io.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
		);
		for (const el of els) io.observe(el);
		return () => io.disconnect();
	}, []);

	return (
		<div ref={ref}>
			<div className="grain" aria-hidden="true" />
			<Header />
			<main id="top">
				<Hero />
				<Manifesto />
				<HowItWorks />
				<Compare />
				<Couples />
				<Pricing />
				<Faq />
				<Final />
			</main>
			<Footer />
		</div>
	);
}
