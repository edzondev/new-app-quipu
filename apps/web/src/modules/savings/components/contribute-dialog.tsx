import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { useSingleMutation } from "#/hooks/use-single-mutation";
import { readError } from "#/lib/read-error";
import { formatCents } from "@quipu/backend/shared/format";
import { parseCents } from "#/lib/budget";

import {
	FormSheetPopup,
	FormSheetHeader,
	FormSheetPanel,
	FormSheetTitle,
	FormSheetFooter,
} from "#/components/form-sheet";
import { AmountField } from "#/components/amount-field";
import { DeleteButton } from "#/modules/register/delete-button";
import type { Movement } from "#/modules/register/movement-draft";
import type { Goal } from "./goal-card";
export function ContributeForm({
	goal,
	row,
	onDone,
}: ({ goal: Goal; row?: never } | { goal?: never; row: Movement }) & { onDone: () => void }) {
	const [value, set] = useState(row ? formatCents(row.amountCents) : "");
	const add = useConvexMutation(api.transactions.addSaving);
	const update = useConvexMutation(api.transactions.updateSaving);
	const remove = useConvexMutation(api.transactions.deleteSaving);
	const amountCents = parseCents(value);
	const save = useSingleMutation({
		mutationFn: async (deleting: boolean) => {
			if (row && deleting) return remove({ id: row.id });

			if (!amountCents) return;
			return row
				? update({ id: row.id, amountCents, note: row.note ?? undefined })
				: add({ goalId: goal.id, amountCents });
		},
		onSuccess: onDone,
	});
	return (
		<FormSheetPopup>
			<FormSheetHeader>
				<FormSheetTitle>{goal ? "Aportar · " + goal.name : "Editar ahorro"}</FormSheetTitle>
			</FormSheetHeader>
			<FormSheetPanel>
				<AmountField
					label="Monto"
					large
					value={value}
					onChange={set}
					error={
						value && !amountCents
							? "Revisa el monto."
							: save.isError
								? readError(save.error)
								: undefined
					}
				/>
			</FormSheetPanel>
			<FormSheetFooter>
				{row && (
					<DeleteButton
						prompt="¿Eliminar este ahorro?"
						disabled={save.isPending}
						onDelete={() => save.mutate(true)}
					/>
				)}
				<Button disabled={!amountCents} loading={save.isPending} onClick={() => save.mutate(false)}>
					{goal ? "Aportar" : "Guardar"}
				</Button>
			</FormSheetFooter>
		</FormSheetPopup>
	);
}
