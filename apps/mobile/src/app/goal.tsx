import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { NAME_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { router, useLocalSearchParams } from "expo-router";
import { type ReactNode, useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import AngleLeft from "reicon-react-native/icons/AngleLeft";
import AngleRight from "reicon-react-native/icons/AngleRight";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FullScreenForm, useCloseScreen } from "@/components/ui/full-screen-form";
import { OptionList } from "@/components/ui/option-list";
import { SheetHeader } from "@/components/ui/sheet-header";
import { TextField } from "@/components/ui/text-field";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import { DayRow } from "@/features/cycle/day-row";
import { MoneyField } from "@/features/onboarding/money-field";
import { ConfirmView, WarningText } from "@/features/savings/confirm-view";
import {
	type GoalDraft,
	goalDraft,
	goalFields,
	monthOptions,
	removeGoalText,
	singleLine,
	targetMonthLabel,
} from "@/features/savings/savings";
import { useSavingActions } from "@/features/savings/use-saving-actions";
import { hasChanges } from "@/lib/has-changes";
import { useThemeColor } from "@/lib/use-theme-color";

type Space = "personal" | "household";
type Goal = FunctionReturnType<typeof api.goals.list>[number];

function YearButton({
	label,
	disabled,
	onPress,
	children,
}: {
	label: string;
	disabled: boolean;
	onPress: () => void;
	children: ReactNode;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			className={`size-11 items-center justify-center active:opacity-60 ${disabled ? "opacity-40" : ""}`}
		>
			{children}
		</Pressable>
	);
}

/** «¿Para cuándo?»: one year at a time, from this one on, like the web's month grid. Past months are not offered. */
function GoalMonthList({
	value,
	today,
	onPick,
}: {
	value: string;
	today: string;
	onPick: (month: string) => void;
}) {
	const foreground = useThemeColor("--color-foreground");
	const thisYear = Number(today.slice(0, 4));
	// Starts on the chosen month's year; one already past starts on this year.
	const [year, setYear] = useState(Math.max(thisYear, Number(value.slice(0, 4)) || thisYear));

	return (
		<View>
			<SheetHeader title="¿Para cuándo?" />
			<View className="mt-1.5 flex-row items-center justify-between">
				<YearButton
					label="Año anterior"
					disabled={year <= thisYear}
					onPress={() => setYear(year - 1)}
				>
					<AngleLeft size={20} color={foreground} />
				</YearButton>
				<Text className="font-mono text-base text-foreground">{year}</Text>
				<YearButton label="Año siguiente" disabled={false} onPress={() => setYear(year + 1)}>
					<AngleRight size={20} color={foreground} />
				</YearButton>
			</View>
			<OptionList options={monthOptions(year, today)} value={value} onPick={onPick} />
		</View>
	);
}

/**
 * G4 and G4e: creates a goal, or edits and deletes `goal`. When the backend asks for Plus, the offer opens
 * over this form and closing it brings the form back as it was. The errors show from the first save on.
 */
function GoalForm({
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
				<WarningText>{errors?.name ?? null}</WarningText>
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
				<WarningText>{errors?.amount ?? null}</WarningText>
			</Field>
			<DayRow
				label="Para cuándo · opcional"
				value={targetMonthLabel(draft.month || null)}
				accessibilityLabel={`Para cuándo, ${targetMonthLabel(draft.month || null)}. Cambiar`}
				onPress={() => open("month")}
				testID="goal-month"
			/>
			<WarningText>{actions.error}</WarningText>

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

/** Reads the cache that Ahorros already filled, with the same key. Only an edit needs its goal first. */
function GoalBody({
	space,
	today,
	editId,
}: {
	space: Space;
	today: string;
	editId: string | null;
}) {
	const { data: goals } = useQuery(convexQuery(api.goals.list, { space }));

	const found = goals?.find((item) => item.id === editId) ?? null;
	// Gone (just deleted here, or from another device): the screen closes.
	const close = useCloseScreen(editId !== null && goals !== undefined && !found);
	// The last goal found stays while the screen slides away, so the form does not blank out under it.
	const [lastFound, setLastFound] = useState(found);
	if (found !== null && found !== lastFound) setLastFound(found);
	const goal = found ?? lastFound;
	// The goal is still loading: nothing to edit yet.
	if (editId !== null && !goal) return null;

	return <GoalForm key={goal?.id} space={space} goal={goal} today={today} onClose={close} />;
}

export default function GoalScreen() {
	const params = useLocalSearchParams();
	const space = params.space === "household" ? "household" : "personal";
	const editId = typeof params.edit === "string" ? params.edit : null;
	// The day is read once, when the screen opens: a change underneath must not wipe what is typed.
	const [today] = useState(getLimaDate);

	return <GoalBody space={space} today={today} editId={editId} />;
}
