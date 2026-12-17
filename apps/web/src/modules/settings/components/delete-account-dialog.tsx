import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";

import { Button } from "#/components/ui/button";
import { readError } from "#/lib/read-error";

import { ActionDialog } from "./action-dialog";
import { authClient, reloadTo } from "#/lib/auth-client";
import { FormSheetTitle, FormSheetPanel } from "#/components/form-sheet";
export function DeleteAccountDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
	const remove = useConvexMutation(api.accountDeletion.deleteAccount);
	const erase = useMutation({
		mutationFn: async () => {
			await remove({});
			await authClient.signOut().catch(() => undefined);
			await reloadTo("/sign-in");
		},
	});
	return (
		<ActionDialog label="Eliminar cuenta" defaultOpen={defaultOpen}>
			{(close) => (
				<FormSheetPanel className="grid gap-5">
					<FormSheetTitle>¿Eliminar tu cuenta?</FormSheetTitle>
					<p>Se borran al instante tus movimientos, ciclos, metas y perfil.</p>
					{erase.isError && (
						<p role="alert" className="text-warning-foreground">
							{readError(erase.error, "Algo salió mal. Inténtalo otra vez.")}
						</p>
					)}
					<Button loading={erase.isPending} onClick={() => erase.mutate()}>
						Eliminar cuenta
					</Button>
					<Button variant="outline" disabled={erase.isPending} onClick={close}>
						Cancelar
					</Button>
				</FormSheetPanel>
			)}
		</ActionDialog>
	);
}
