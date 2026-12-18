import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Text, View } from "react-native";
import { CorrectScreen, type Movement, MovementCard } from "@/features/register";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { useOneAtATime } from "@/lib/form";
import { Button, ErrorText, errorText, money, Sheet } from "@/lib/ui";

export type ListRow = FunctionReturnType<typeof api.transactions.list>["rows"][number];

const KIND_NAMES: Record<ListRow["kind"], string> = {
	expense: "Gasto",
	income: "Ingreso",
	saving: "Ahorro",
};

/** The row's concept, or its kind when it has none. */
export function rowName(row: ListRow): string {
	return row.note ?? KIND_NAMES[row.kind];
}

function toMovement(row: ListRow): Movement {
	const note = row.note ?? "";
	if (row.kind === "income") {
		return {
			kind: "income",
			extra: row.extra ? "other" : null,
			amountCents: row.amountCents,
			note,
		};
	}
	return { kind: "spend", pocket: row.envelope ?? "needs", amountCents: row.amountCents, note };
}

/**
 * X (edit: «Guardar» and «Eliminar») and W (delete: «Eliminar» and «Cancelar») for one row. The
 * server only changes an expense's amount, pocket and note, and an income's or saving's amount and
 * note.
 */
export function MovementSheet({
	row,
	startMode,
	isOpen,
	onClose,
}: {
	row: ListRow;
	startMode: "edit" | "delete";
	isOpen: boolean;
	onClose: () => void;
}) {
	const [mode, setMode] = useState(startMode);
	const [movement, setMovement] = useState(() => toMovement(row));
	const [correcting, setCorrecting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const updateExpense = useMutation(api.transactions.updateExpense);
	const updateIncome = useMutation(api.transactions.updateIncome);
	const updateSaving = useMutation(api.transactions.updateSaving);
	const deleteExpense = useMutation(api.transactions.deleteExpense);
	const deleteIncome = useMutation(api.transactions.deleteIncome);
	const deleteSaving = useMutation(api.transactions.deleteSaving);

	function update() {
		const { note } = movement;
		const amountCents = movement.amountCents ?? row.amountCents;
		if (row.kind === "income") return updateIncome({ id: row.id, amountCents, note });
		if (row.kind === "saving") return updateSaving({ id: row.id, amountCents, note });
		const envelope = movement.kind === "spend" && movement.pocket === "wants" ? "wants" : "needs";
		return updateExpense({ id: row.id, amountCents, envelope, note });
	}

	function remove() {
		if (row.kind === "income") return deleteIncome({ id: row.id });
		if (row.kind === "saving") return deleteSaving({ id: row.id });
		return deleteExpense({ id: row.id });
	}

	function run(action: () => Promise<null>, onDone: () => void) {
		return async () => {
			setError(null);
			setBusy(true);
			// No «finally»: React Compiler does not handle it yet and would skip this component.
			try {
				await action();
				setBusy(false);
				onDone();
			} catch (caught) {
				setBusy(false);
				setError(errorText(caught));
			}
		};
	}

	const save = useOneAtATime(
		run(update, () => {
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
			onClose();
		}),
	);
	const erase = useOneAtATime(run(remove, onClose));

	return (
		<>
			<Sheet isPresented={isOpen && !correcting} onDismiss={onClose}>
				{mode === "edit" ? (
					<View>
						<MovementCard
							movement={movement}
							size="sheet"
							editing
							disabled={busy}
							onChange={setMovement}
							onAmountPress={() => setCorrecting(true)}
						/>
						{error ? (
							<View className="mt-3">
								<ErrorText>{error}</ErrorText>
							</View>
						) : null}
						<View className="mt-4.5 gap-1">
							<Button label="Guardar" variant="primary" disabled={busy} onPress={save} />
							<Button
								label="Eliminar"
								variant="text-warning"
								disabled={busy}
								onPress={() => {
									setError(null);
									setMode("delete");
								}}
							/>
						</View>
					</View>
				) : (
					<View>
						<Text className="mt-1 mb-1.5 font-display text-[25px] leading-[30px] text-foreground">
							¿Eliminar {rowName(row)}?
						</Text>
						{row.envelope ? (
							<Text className="font-sans text-[15px] leading-[22px] text-muted-foreground">
								{money(row.amountCents)} vuelve a {ENVELOPE_LABELS[row.envelope]}
							</Text>
						) : null}
						{error ? (
							<View className="mt-3">
								<ErrorText>{error}</ErrorText>
							</View>
						) : null}
						<View className="mt-4.5 gap-1">
							<Button label="Eliminar" variant="warning" disabled={busy} onPress={erase} />
							<Button label="Cancelar" variant="text" disabled={busy} onPress={onClose} />
						</View>
					</View>
				)}
			</Sheet>
			{correcting ? (
				<CorrectScreen
					movement={movement}
					editing
					onApply={(corrected) => {
						setMovement(corrected);
						setCorrecting(false);
					}}
					onClose={() => setCorrecting(false)}
				/>
			) : null}
		</>
	);
}
