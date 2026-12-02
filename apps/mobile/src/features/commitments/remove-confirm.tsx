import { ConfirmView } from "@/components/ui/confirm-view";
import type { Space } from "@/features/household/space";
import type { CommitmentItem } from "./commitments";
import { useCommitmentActions } from "./use-commitment-actions";

/** The web's confirmation, in the same sheet like D4. */
export function RemoveConfirm({
	space,
	item,
	onCancel,
	onDone,
}: {
	space: Space;
	item: CommitmentItem;
	onCancel: () => void;
	onDone: () => void;
}) {
	const actions = useCommitmentActions(space);

	async function remove() {
		if (await actions.run({ kind: "remove", id: item.id })) onDone();
	}

	return (
		<ConfirmView
			title="¿Borrar el compromiso?"
			body={`«${item.name}» deja de reservar dinero. Los pagos que ya hiciste se quedan en Movimientos.`}
			confirmLabel="Borrar compromiso"
			cancelLabel="Mantener compromiso"
			pending={actions.pending}
			error={actions.error}
			onConfirm={() => void remove()}
			onCancel={onCancel}
			confirmTestID="commitment-delete-confirm"
			cancelTestID="commitment-delete-keep"
		/>
	);
}
