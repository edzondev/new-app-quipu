import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "#/modules/landing/legal-page";
import { TermsText } from "#/modules/landing/terms-text";

export const Route = createFileRoute("/terminos")({
	head: () => ({ meta: [{ title: "Términos y Condiciones · Quipu" }] }),
	component: () => (
		<LegalPage>
			<TermsText />
		</LegalPage>
	),
});
