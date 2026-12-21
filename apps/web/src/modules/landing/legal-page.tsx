import type { ReactNode } from "react";
import { QuipuHeader } from "#/components/quipu-header";
import { ThemeToggle } from "#/components/theme-toggle";

/** Layout for the legal texts: the app's header and plain, readable prose. */
export function LegalPage({ children }: { children: ReactNode }) {
	return (
		<div className="min-h-svh bg-background text-foreground">
			<QuipuHeader>
				<ThemeToggle />
			</QuipuHeader>
			<main className="mx-auto max-w-2xl px-6 pb-20 text-[15px] leading-relaxed [&_a]:text-primary [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_code]:text-sm [&_h1]:mb-6 [&_h1]:font-heading [&_h1]:text-3xl [&_h1]:font-medium [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-medium [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:font-medium [&_hr]:my-8 [&_hr]:border-border [&_li]:mt-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_table]:my-4 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:text-left [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
				<article className="overflow-x-auto">{children}</article>
			</main>
		</div>
	);
}
