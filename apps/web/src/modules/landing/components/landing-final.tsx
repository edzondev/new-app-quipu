import { useRef } from "react";
import { FINAL } from "../landing-data";
import { usePointerParallax } from "../motion";
import { SignUpButton, wrap } from "./preview-parts";
import { QuipuScene } from "./quipu-scene";

/** The quipu of the hero comes back at sunset, every knot of the month tied. */
export function LandingFinal() {
	const section = useRef<HTMLElement>(null);
	usePointerParallax(section);
	return (
		<section
			ref={section}
			aria-labelledby="final-title"
			className="landing-sunset relative overflow-hidden pt-24 sm:pt-32"
		>
			<div data-reveal="" className={`${wrap} relative z-10 text-center`}>
				<h2
					id="final-title"
					className="font-heading text-[clamp(40px,6vw,72px)] leading-[1.06] font-normal tracking-[-0.045em] text-balance text-foreground"
				>
					{FINAL.title[0]}
					<br />
					{FINAL.title[1]}
				</h2>
				<p className="mx-auto mt-5 max-w-120 text-[15px] leading-[1.75] text-muted-foreground">
					{FINAL.text}
				</p>
				<SignUpButton size="xl" className="mt-8 min-h-13 rounded-full px-7 max-sm:w-full">
					{FINAL.cta}
				</SignUpButton>
			</div>
			<div className="final-scene relative -mt-6 sm:-mt-16 lg:-mt-24">
				<QuipuScene variant="sunset" />
			</div>
		</section>
	);
}
