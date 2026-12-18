// Editing a movement, from Inicio or Movimientos.
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { View } from "react-native";
import { amountSchema, amountText, parseCents } from "@/lib/amount";
import { requireConnection, saveForm, useAppForm, useSave } from "@/lib/form";
import { showToast } from "@/lib/toast";
import { Button, Eyebrow, Heading, Help, Lead, money, SheetActions, TextButton } from "@/lib/ui";
import { conceptOf, type ListRow, toRestore } from "./row";

/** Amount, concept and envelope of a movement. «Eliminar» asks first, then leaves a «Deshacer». */
export function MovementSheet({ row, onClose }: { row: ListRow; onClose: () => void }) {
	const updateExpense = useMutation(api.transactions.updateExpense);
	const updateIncome = useMutation(api.transactions.updateIncome);
	const [confirming, setConfirming] = useState(false);
	const form = useAppForm({
		defaultValues: {
			amount: amountText(row.amountCents),
			concept: row.note ?? "",
			envelope: row.envelope ?? "needs",
		},
		onSubmit: async ({ value, formApi }) => {
			const fields = {
				id: row.id,
				amountCents: parseCents(value.amount) ?? 0,
				note: value.concept,
			};
			await saveForm(formApi, "amount", async () => {
				if (row.envelope) await updateExpense({ ...fields, envelope: value.envelope });
				else await updateIncome(fields);
				onClose();
			});
		},
	});
	if (confirming) return <MovementDelete row={row} onClose={onClose} />;
	return (
		<View className="flex-1">
			<View className="mb-1.5">
				<Eyebrow>{row.envelope ? "Gasto" : "Ingreso"}</Eyebrow>
			</View>
			<form.AppField name="amount" validators={{ onSubmit: amountSchema }}>
				{(field) => <field.AmountField />}
			</form.AppField>
			<form.AppField name="concept">
				{(field) => <field.ConceptField placeholder={conceptOf({ ...row, note: null })} />}
			</form.AppField>
			{row.envelope ? (
				<form.AppField name="envelope">{(field) => <field.EnvelopeField />}</form.AppField>
			) : null}
			<SheetActions>
				<form.AppForm>
					<form.SubmitButton label="Guardar" />
				</form.AppForm>
				<TextButton label="Eliminar" tone="warning" onPress={() => setConfirming(true)} />
			</SheetActions>
		</View>
	);
}

/** Asks before deleting. «Eliminar» deletes it and leaves a «Deshacer»; «Cancelar» keeps it. */
export function MovementDelete({ row, onClose }: { row: ListRow; onClose: () => void }) {
	const remove = useMutation(api.transactions.deleteMovements);
	const add = useMutation(api.transactions.addMovements);
	const { save, saving, error } = useSave();
	return (
		<View>
			<Heading>¿Eliminar este movimiento?</Heading>
			<Lead>
				{conceptOf(row)} · {money(row.amountCents)}
			</Lead>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Eliminar"
					variant="warning"
					waiting={saving}
					onPress={() =>
						save(async () => {
							await remove({ ids: [row.id] });
							onClose();
							showToast(`${conceptOf(row)} eliminado`, async () => {
								await requireConnection();
								await add({ movements: [toRestore(row)] });
							});
						})
					}
				/>
				<TextButton label="Cancelar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}
