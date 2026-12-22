import { createFileRoute } from "@tanstack/react-router";
import { ClaimPage } from "#/modules/claims/claim-page";

export const Route = createFileRoute("/libro-de-reclamaciones")({
	head: () => ({ meta: [{ title: "Libro de Reclamaciones · Quipu" }] }),
	component: ClaimPage,
});
