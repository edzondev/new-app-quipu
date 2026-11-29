import DateTimePicker from "@expo/ui/community/datetime-picker";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { NAME_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { dueMonthText, dueMonthTitle } from "@quipu/backend/shared/commitments";
import {
	formatDay,
	formatLocalDate,
	getLimaDate,
	parseLocalDate,
} from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { Field, FieldError } from "@/components/ui/field";
import { FullScreenForm, useCloseScreen } from "@/components/ui/full-screen-form";
import { OptionList } from "@/components/ui/option-list";
import { SectionLabel } from "@/components/ui/section-label";
import { Segmented } from "@/components/ui/segmented";
import { SheetHeader } from "@/components/ui/sheet-header";
import { TextField } from "@/components/ui/text-field";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import { RemoveConfirm } from "@/features/commitments/commitment-sheet";
import {
	commitmentFields,
	type CommitmentDraft,
	FREQUENCIES,
	FREQUENCY_LABELS,
	initialDraft,
	monthDayOptions,
	RULE_KINDS,
	RULE_LABELS,
	ruleAmountOptions,
	thisMonthLine,
} from "@/features/commitments/commitments";
import { useCommitmentActions } from "@/features/commitments/use-commitment-actions";
import { DayRow } from "@/features/cycle/day-row";
import { MoneyField } from "@/features/onboarding/money-field";
import { EXPENSE_ENVELOPE_LABELS, EXPENSE_ENVELOPES } from "@/features/register/register";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { hasChanges } from "@/lib/has-changes";
import { useThemeColor } from "@/lib/use-theme-color";

type Space = "personal" | "household";
type Item = FunctionReturnType<typeof api.commitments.list>["items"][number];
type Picking = "day" | "beforeEnd" | "due" | "remove" | "date" | null;

const ENVELOPE_DOTS = EXPENSE_ENVELOPES.map((envelope) => ENVELOPE_DOT[envelope]);
const AMOUNT_TITLES = { day: "Día del mes", beforeEnd: "Días antes del fin" } as const;
const AMOUNT_PLACEHOLDERS = { day: "Día", beforeEnd: "Días" } as const;

const dueDay = (item: Item) => String(Number(item.dueDate.slice(8)));

/** F2d: the days 1–31 in a grid, the chosen one in clay. It keeps its own pick until «Listo». */
function DayGrid({ value, onDone }: { value: string; onDone: (day: string) => void }) {
	const [selected, setSelected] = useState(value);

	return (
		<View>
			<SheetHeader title={AMOUNT_TITLES.day} />
			<View className="mt-2 flex-row flex-wrap">
				{ruleAmountOptions("day").map(({ value: day }) => {
					const isSelected = day === selected;
					return (
						<Pressable
							key={day}
							accessibilityRole="button"
							accessibilityLabel={`Día ${day}`}
							accessibilityState={{ selected: isSelected }}
							onPress={() => setSelected(day)}
							className="min-h-11 w-[14.28%] items-center justify-center active:opacity-60"
						>
							<View
								className={`size-10 items-center justify-center rounded-full ${isSelected ? "bg-primary" : ""}`}
							>
								<Text
									className={`text-[15px] ${isSelected ? "font-semibold text-primary-foreground" : "text-foreground"}`}
								>
									{day}
								</Text>
							</View>
						</Pressable>
					);
				})}
			</View>
			<Text className="mt-3 text-[13px] text-muted-foreground">
				Si el mes no tiene ese día, se usa el último.
			</Text>
			<View className="mt-4 mb-2">
				<Button label="Listo" disabled={!selected} onPress={() => onDone(selected)} />
			</View>
		</View>
	);
}

/** «Este mes vence… › Día 28», only for a monthly: it opens the days of the charge's month. */
function DueMonthRow({ item, today, onPress }: { item: Item; today: string; onPress: () => void }) {
	if (!item.rule) return null;
	const title = dueMonthTitle(item.dueDate.slice(0, 7), today);
	return (
		<DayRow
			label={title}
			value={`Día ${dueDay(item)}`}
			accessibilityLabel={`${title} Día ${dueDay(item)}. Cambiar`}
			onPress={onPress}
		/>
	);
}

/** Any day of the charge's month, also a past one, like the web's calendar. It saves on the pick. */
function DueMonthList({
	space,
	item,
	today,
	onDone,
}: {
	space: Space;
	item: Item;
	today: string;
	onDone: () => void;
}) {
	const actions = useCommitmentActions(space);
	const month = item.dueDate.slice(0, 7);
	if (!item.rule) return null;

	async function pick(day: string) {
		if (await actions.run({ kind: "setDue", id: item.id, month, day: Number(day) })) onDone();
	}

	return (
		<View>
			<SheetHeader title={dueMonthTitle(month, today)} sub={dueMonthText(month, item.rule)} />
			<View className="mt-1.5">
				<OptionList
					options={monthDayOptions(month)}
					value={dueDay(item)}
					onPick={(day) => void pick(day)}
				/>
			</View>
			<FieldError>{actions.error}</FieldError>
		</View>
	);
}

/**
 * F2 and F2e: adds a commitment, or edits `item`. The errors show from the first «Guardar» on, like the web.
 * The pickers are sheets over the form, so what is typed stays while one is open.
 */
function CommitmentForm({
	space,
	item,
	today,
	onClose,
}: {
	space: Space;
	item: Item | null;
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

/**
 * Reads the cache that Compromisos already filled, with the same key: it opens no cycle and waits for
 * nothing. Only an edit needs its row first.
 */
function CommitmentBody({
	space,
	today,
	editId,
}: {
	space: Space;
	today: string;
	editId: string | null;
}) {
	const { data: list } = useQuery(convexQuery(api.commitments.list, { space, today }));

	const found = list?.items.find((row) => row.id === editId && row.status !== "paid") ?? null;
	// Gone (just deleted here, or from another device) or already paid: the screen closes.
	const close = useCloseScreen(editId !== null && list !== undefined && !found);
	// The last row found stays while the screen slides away, so the form does not blank out under it.
	const [lastFound, setLastFound] = useState(found);
	if (found !== null && found !== lastFound) setLastFound(found);
	const item = found ?? lastFound;
	// The row is still loading: nothing to edit yet.
	if (editId !== null && !item) return null;

	return <CommitmentForm key={item?.id} space={space} item={item} today={today} onClose={close} />;
}

export default function CommitmentScreen() {
	const params = useLocalSearchParams();
	const space = params.space === "household" ? "household" : "personal";
	const editId = typeof params.edit === "string" ? params.edit : null;
	// The day is read once, when the screen opens: a change underneath must not wipe what is typed.
	const [today] = useState(getLimaDate);

	return <CommitmentBody space={space} today={today} editId={editId} />;
}
