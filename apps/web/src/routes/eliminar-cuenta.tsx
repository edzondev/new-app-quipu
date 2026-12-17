import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { DeleteAccountDialog } from "#/modules/settings/components/delete-account-dialog";
export const Route = createFileRoute("/eliminar-cuenta")({ component: DeletePage });
function DeletePage() {
	const { isAuthenticated } = Route.useRouteContext();
	return (
		<main className="mx-auto grid max-w-lg gap-6 px-6 py-16">
			<h1 className="font-heading text-3xl">Eliminar cuenta</h1>
			{isAuthenticated ? (
				<ClientOnly>
					<DeleteAccountDialog defaultOpen />
				</ClientOnly>
			) : (
				<Link
					className="text-primary underline"
					to="/sign-in"
					search={{ redirect: "/eliminar-cuenta" }}
				>
					Iniciar sesión para eliminar mi cuenta
				</Link>
			)}
		</main>
	);
}
