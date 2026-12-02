import { FOOTER } from "../landing-data";
import { Brand, wrap } from "./preview-parts";

const LINK = "inline-flex min-h-11 items-center text-xs text-muted-foreground";

export function LandingFooter() {
	return (
		<footer className={`${wrap} pt-10 pb-6`}>
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center sm:gap-5">
				<div className="sm:flex sm:items-center sm:gap-6">
					<a href="#contenido" aria-label={FOOTER.top} className="inline-flex rounded-full">
						<Brand />
					</a>
					<p className="text-xs text-muted-foreground">{FOOTER.tagline}</p>
				</div>
				<ul aria-label={FOOTER.linksLabel} className="flex flex-wrap gap-x-6">
					{FOOTER.links.map((link) => (
						<li key={link.label}>
							{"href" in link ? (
								<a
									href={link.href}
									{...(link.href.startsWith("http")
										? { target: "_blank", rel: "noopener noreferrer" }
										: {})}
									className={`${LINK} transition-colors duration-150 hover:text-foreground`}
								>
									{link.label}
								</a>
							) : (
								<span className={LINK}>{link.label}</span>
							)}
						</li>
					))}
				</ul>
			</div>
			<div className="mt-4 flex flex-col justify-between gap-3 border-t border-border pt-4.5 text-xs text-muted-foreground sm:mt-6 sm:flex-row">
				<span>{FOOTER.copyright}</span>
				<span>{FOOTER.made}</span>
			</div>
		</footer>
	);
}
