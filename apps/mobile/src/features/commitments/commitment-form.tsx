import DateTimePicker from "@expo/ui/community/datetime-picker";
import { NAME_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { formatDay, formatLocalDate, parseLocalDate } from "@quipu/backend/shared/dates";
import { useState } from "react";
import { Keyboard, Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { Field, FieldError } from "@/components/ui/field";
import { FullScreenForm } from "@/components/ui/full-screen-form";
import { MoneyField } from "@/components/ui/money-field";
import { OptionList } from "@/components/ui/option-list";
import { SectionLabel } from "@/components/ui/section-label";
import { Segmented } from "@/components/ui/segmented";
import { SheetHeader } from "@/components/ui/sheet-header";
import { TextField } from "@/components/ui/text-field";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import { DayRow } from "@/features/cycle/day-row";
import type { Space } from "@/features/household/space";
import { EXPENSE_ENVELOPE_LABELS, EXPENSE_ENVELOPES } from "@/features/register/register";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { hasChanges } from "@/lib/has-changes";
import { useThemeColor } from "@/lib/use-theme-color";
import {
	AMOUNT_PLACEHOLDERS,
	AMOUNT_TITLES,
	type CommitmentDraft,
	type CommitmentItem,
	commitmentFields,
	FREQUENCIES,
	FREQUENCY_LABELS,
	initialDraft,
	RULE_KINDS,
	RULE_LABELS,
	ruleAmountOptions,
	thisMonthLine,
} from "./commitments";
import { DayGrid } from "./day-grid";
import { DueMonthList } from "./due-month-list";
import { DueMonthRow } from "./due-month-row";
import { RemoveConfirm } from "./remove-confirm";
import { useCommitmentActions } from "./use-commitment-actions";

type Picking = "day" | "beforeEnd" | "due" | "remove" | "date" | null;

const ENVELOPE_DOTS = EXPENSE_ENVELOPES.map((envelope) => ENVELOPE_DOT[envelope]);

/**
 * F2 and F2e: adds a commitment, or edits `item`. The errors show from the first «Guardar» on, like the web.
 * The pickers are sheets over the form, so what is typed stays while one is open.
 */
export function CommitmentForm({
	space,
	item,
	today,
	onClose,
}: {
	space: Space;
	item: CommitmentItem | null;
	today: string;
	onClose: () => void;
}) {
	// The first render's draft: what the form opened with.
	const [initial] = useState(() => initialDraft(item));
	const [draft, setDraft] = useState(initial);
	const [submitted, setSubmitted] = useState(false);
	const [picking, setPicking] = useState<Picking>(null);
	const actions = useCommitmentActions(space);
	const primary = useThemeColor("--color-primary");
	const changed = hasChanges(initial, draft);
	const result = commitmentFields(draft);
	const errors = submitted && !result.ok ? result.errors : {};
	const change = (patch: Partial<CommitmentDraft>) =>
		setDraft((current) => ({ ...current, ...patch }));
	const close = () => setPicking(null);
	const amountKind =
		draft.ruleKind === "day" || draft.ruleKind === "beforeEnd" ? draft.ruleKind : null;
	const monthLine =
		draft.frequency === "monthly" ? thisMonthLine(draft, item?.adjustment ?? null, today) : null;

	function open(next: NonNullable<Picking>) {
		Keyboard.dismiss();
		setPicking(next);
	}

	async function save() {
		setSubmitted(true);
		if (!result.ok) return;
		if (await actions.run({ kind: "save", id: item?.id, fields: result.fields })) onClose();
	}

	return (
		<FullScreenForm
			title={item ? "Editar compromiso" : "Nuevo compromiso"}
			changed={changed}
			onClose={onClose}
			footer={
				<Button
					label={item ? "Guardar cambios" : "Guardar compromiso"}
					loading={actions.pending}
					disabled={item !== null && !changed}
					onPress={() => void save()}
					testID="commitment-save"
				/>
			}
		>
			<View className="mt-2">
				<Segmented
					options={FREQUENCY_LABELS}
					selectedIndex={FREQUENCIES.indexOf(draft.frequency)}
					onChange={(index) => change({ frequency: FREQUENCIES[index] })}
				/>
			</View>

			<Field label="Nombre">
				<TextField
					value={draft.name}
					onChangeText={(name) => change({ name })}
					placeholder="ej. Luz del Sur"
					maxLength={NAME_MAX_LENGTH}
					accessibilityLabel="Nombre"
					testID="commitment-name"
				/>
				<FieldError>{errors.name}</FieldError>
			</Field>

			<View className="mt-2">
				<MoneyField
					label="Monto"
					testID="commitment-amount"
					value={draft.amount}
					onChange={(amount) => change({ amount })}
					invalid={Boolean(errors.amount)}
				/>
				<FieldError>{errors.amount}</FieldError>
			</View>

			{draft.frequency === "monthly" ? (
				<Field label="Vence">
					<View className="mt-2.5">
						<Chips
							options={RULE_LABELS}
							selectedIndex={RULE_KINDS.indexOf(draft.ruleKind)}
							onChange={(index) => change({ ruleKind: RULE_KINDS[index], ruleAmount: "" })}
							testID="commitment-due-kind"
							optionTestIDs={RULE_KINDS.map((kind) => `commitment-due-kind-${kind}`)}
						/>
					</View>
					{amountKind ? (
						<DayRow
							label={AMOUNT_TITLES[amountKind]}
							value={
								ruleAmountOptions(amountKind).find((option) => option.value === draft.ruleAmount)
									?.label ?? AMOUNT_PLACEHOLDERS[amountKind]
							}
							accessibilityLabel={`${AMOUNT_TITLES[amountKind]}. Cambiar`}
							onPress={() => open(amountKind)}
							testID="commitment-due-day"
						/>
					) : null}
					{monthLine ? (
						<Text className="mt-1 text-[13px] text-muted-foreground">{monthLine}</Text>
					) : null}
					{item ? <DueMonthRow item={item} today={today} onPress={() => open("due")} /> : null}
				</Field>
			) : (
				<DayRow
					label="Vence"
					value={draft.date ? formatDay(draft.date) : "Fecha"}
					accessibilityLabel="Vence. Cambiar"
					onPress={() => open("date")}
				/>
			)}
			<FieldError>{errors.due}</FieldError>

			<View className="mt-3.5">
				<SectionLabel>Sale de</SectionLabel>
				<View className="mt-2.5">
					<Chips
						options={EXPENSE_ENVELOPE_LABELS}
						dots={ENVELOPE_DOTS}
						selectedIndex={EXPENSE_ENVELOPES.indexOf(draft.envelope)}
						onChange={(index) => change({ envelope: EXPENSE_ENVELOPES[index] })}
					/>
				</View>
			</View>

			<FieldError>{actions.error}</FieldError>

			{item ? (
				<WarningTextButton
					label="Borrar compromiso"
					testID="commitment-delete"
					onPress={() => open("remove")}
				/>
			) : null}

			<BottomSheet isPresented={picking === "day"} onDismiss={close}>
				{picking === "day" ? (
					<DayGrid
						value={draft.ruleAmount}
						onDone={(ruleAmount) => {
							change({ ruleAmount });
							close();
						}}
					/>
				) : null}
			</BottomSheet>

			<BottomSheet isPresented={picking === "beforeEnd"} onDismiss={close}>
				{picking === "beforeEnd" ? (
					<>
						<SheetHeader title={AMOUNT_TITLES.beforeEnd} />
						<View className="mt-1.5">
							<OptionList
								options={ruleAmountOptions("beforeEnd")}
								value={draft.ruleAmount}
								onPick={(ruleAmount) => {
									change({ ruleAmount });
									close();
								}}
							/>
						</View>
					</>
				) : null}
			</BottomSheet>

			<BottomSheet isPresented={picking === "due"} onDismiss={close}>
				{item && picking === "due" ? (
					<DueMonthList space={space} item={item} today={today} onDone={close} />
				) : null}
			</BottomSheet>

			<BottomSheet isPresented={picking === "remove"} onDismiss={close}>
				{item && picking === "remove" ? (
					<RemoveConfirm space={space} item={item} onCancel={close} onDone={onClose} />
				) : null}
			</BottomSheet>

			{picking === "date" ? (
				<DateTimePicker
					mode="date"
					// A one-off is due today or later, like the web's calendar.
					value={parseLocalDate(draft.date || today)}
					minimumDate={parseLocalDate(today)}
					accentColor={primary}
					onValueChange={(_, picked) => {
						close();
						change({ date: formatLocalDate(picked) });
					}}
					onDismiss={close}
				/>
			) : null}
		</FullScreenForm>
	);
}
