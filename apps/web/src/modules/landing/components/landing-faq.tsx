import {
	Accordion,
	AccordionItem,
	AccordionPanel,
	AccordionTrigger,
} from "#/components/ui/accordion";
import { FAQ, FAQ_SECTION } from "../landing-data";
import { Eyebrow, wrap } from "./preview-parts";

export function LandingFaq() {
	return (
		<section
			id="preguntas"
			aria-labelledby="faq-title"
			className={`${wrap} pb-24 sm:pb-32 lg:pb-44`}
		>
			<div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20">
				<div data-reveal="">
					<Eyebrow index={FAQ_SECTION.index}>{FAQ_SECTION.eyebrow}</Eyebrow>
					<h2
						id="faq-title"
						className="mt-4 font-heading text-[41px] leading-[1.06] font-normal tracking-[-0.045em] text-foreground sm:text-[clamp(38px,4.2vw,56px)]"
					>
						{FAQ_SECTION.title[0]}
						<br />
						{FAQ_SECTION.title[1]}
					</h2>
				</div>
				<Accordion
					data-reveal=""
					defaultValue={[FAQ[0].question]}
					className="border-t border-input"
				>
					{FAQ.map((item) => (
						<AccordionItem key={item.question} value={item.question} className="border-input">
							<AccordionTrigger className="min-h-18 items-center py-5 text-sm font-semibold text-foreground sm:text-[15px]">
								{item.question}
							</AccordionTrigger>
							<AccordionPanel className="pr-5 pb-6 text-[13px] leading-[1.9] sm:pr-8 sm:text-sm">
								{item.answer}
							</AccordionPanel>
						</AccordionItem>
					))}
				</Accordion>
			</div>
		</section>
	);
}
