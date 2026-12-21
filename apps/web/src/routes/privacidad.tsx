import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "#/modules/landing/legal-page";
import { PrivacyText } from "#/modules/landing/privacy-text";

export const Route = createFileRoute("/privacidad")({
	head: () => ({ meta: [{ title: "Política de Privacidad · Quipu" }] }),
	component: () => (
		<LegalPage>
			<PrivacyText />
		</LegalPage>
	),
});
