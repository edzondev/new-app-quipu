import { NAME_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { router } from "expo-router";
import { useState } from "react";
import { Keyboard } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { ConfirmView } from "@/components/ui/confirm-view";
import { Field, FieldError } from "@/components/ui/field";
import { FullScreenForm } from "@/components/ui/full-screen-form";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import { DayRow } from "@/features/cycle/day-row";
import type { Space } from "@/features/household/space";
import { hasChanges } from "@/lib/has-changes";
import { GoalMonthList } from "./goal-month-list";
import {
	type Goal,
	type GoalDraft,
	goalDraft,
	goalFields,
	removeGoalText,
	singleLine,
	targetMonthLabel,
} from "./savings";
import { useSavingActions } from "./use-saving-actions";

/**
 * G4 and G4e: creates a goal, or edits and deletes `goal`. When the backend asks for Plus, the offer opens
 * over this form and closing it brings the form back as it was. The errors show from the first save on.
 */
export function GoalForm({
	space,
	goal,
	today,
	onClose,
}: {
	space: Space;
	goal: Goal | null;
	today: string;
	onClose: () => void;
}) {
	// The first render's draft: what the form opened with.
	const [initial] = useState(() => goalDraft(goal));
	const [draft, setDraft] = useState(initial);
	const [submitted, setSubmitted] = useState(false);
	const [picking, setPicking] = useState<"month" | "remove" | null>(null);
	const actions = useSavingActions(space, () => {
		Keyboard.dismiss();
		router.push("/plus?feature=goals");
	});
	const changed = hasChanges(initial, draft);
	const result = goalFields(draft);
	const errors = submitted && !result.ok ? result.errors : null;
	const change = (patch: Partial<GoalDraft>) => setDraft((current) => ({ ...current, ...patch }));
	const close = () => setPicking(null);

	function open(next: "month" | "remove") {
		Keyboard.dismiss();
		setPicking(next);
	}

	async function save() {
		setSubmitted(true);
		if (!result.ok) return;
		const ok = goal
			? await actions.run({ kind: "updateGoal", id: goal.id, ...result.fields })
			: await actions.run({ kind: "addGoal", ...result.fields });
		if (ok) onClose();
	}

	async function remove() {
		if (goal && (await actions.run({ kind: "removeGoal", id: goal.id }))) onClose();
	}

	return (
		<FullScreenForm
			title={goal ? "Editar meta" : "Nueva meta"}
			changed={changed}
			onClose={onClose}
			footer={
				<Button
					label={goal ? "Guardar cambios" : "Crear meta"}
					loading={actions.pending}
					disabled={goal !== null && !changed}
					onPress={() => void save()}
					testID="goal-save"
				/>
			}
		>
			<Field label="Nombre de la meta">
				<TextField
					value={draft.name}
					onChangeText={(name) => change({ name: singleLine(name) })}
					placeholder="ej. Viaje a Cusco"
					maxLength={NAME_MAX_LENGTH}
					accessibilityLabel="Nombre de la meta"
					testID="goal-name"
				/>
				<FieldError className="mt-3">{errors?.name}</FieldError>
			</Field>
			<Field label="Meta">
				<MoneyField
					large
					label="Meta"
					value={draft.amount}
					onChange={(amount) => change({ amount })}
					testID="goal-target"
					invalid={Boolean(errors?.amount)}
				/>
				<FieldError className="mt-3">{errors?.amount}</FieldError>
			</Field>
			<DayRow
				label="Para cuándo · opcional"
				value={targetMonthLabel(draft.month || null)}
				accessibilityLabel={`Para cuándo, ${targetMonthLabel(draft.month || null)}. Cambiar`}
				onPress={() => open("month")}
				testID="goal-month"
			/>
			<FieldError className="mt-3">{actions.error}</FieldError>

			{goal ? (
				<WarningTextButton
					label="Borrar meta"
					testID="goal-delete"
					onPress={() => open("remove")}
				/>
			) : null}

			<BottomSheet isPresented={picking === "month"} onDismiss={close}>
				{picking === "month" ? (
					<GoalMonthList
						value={draft.month}
						today={today}
						onPick={(month) => {
							change({ month });
							close();
						}}
					/>
				) : null}
			</BottomSheet>

			<BottomSheet isPresented={picking === "remove"} onDismiss={close}>
				{goal && picking === "remove" ? (
					<ConfirmView
						title="¿Borrar la meta?"
						body={removeGoalText(goal)}
						confirmLabel="Borrar meta"
						cancelLabel="Mantener meta"
						pending={actions.pending}
						error={actions.error}
						onConfirm={() => void remove()}
						onCancel={close}
					/>
				) : null}
			</BottomSheet>
		</FullScreenForm>
	);
}
