import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { AccountDeletionText } from "#/modules/landing/account-deletion-text";
import { LegalPage } from "#/modules/landing/legal-page";
import { DeleteAccountDialog } from "#/modules/settings/components/delete-account-dialog";

export const Route = createFileRoute("/eliminar-cuenta")({
	head: () => ({ meta: [{ title: "Eliminar cuenta y datos · Quipu" }] }),
	component: DeletePage,
});

// The public deletion page Google Play asks for: the text, then the way to delete the account.
function DeletePage() {
	const { isAuthenticated } = Route.useRouteContext();
	return (
		<LegalPage>
			<AccountDeletionText />
			<h2>Eliminar cuenta</h2>
			{isAuthenticated ? (
				<ClientOnly>
					<DeleteAccountDialog defaultOpen />
				</ClientOnly>
			) : (
				<Link to="/sign-in" search={{ redirect: "/eliminar-cuenta" }}>
					Iniciar sesión para eliminar mi cuenta
				</Link>
			)}
		</LegalPage>
	);
}
