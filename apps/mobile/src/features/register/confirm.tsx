import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { ENVELOPE_DOT, ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { useOneAtATime } from "@/lib/form";
import {
	AmountText,
	Button,
	Chevron,
	ErrorText,
	Eyebrow,
	errorText,
	money,
	Row,
	RowDetail,
	RowValue,
} from "@/lib/ui";
import type { Movement } from "./interpret";

const NO_AMOUNT = "Escribe un monto.";

export function kindLabel(movement: Movement): string {
	if (movement.kind === "income") return "Ingreso";
	return movement.pocket === "savings" ? "Ahorro" : "Gasto";
}

const SEGMENT_ON =
	"h-[42px] flex-1 flex-row items-center justify-center gap-[7px] rounded-full border border-border bg-popover";
const SEGMENT_OFF =
	"h-[42px] flex-1 flex-row items-center justify-center gap-[7px] rounded-full border border-transparent";

type Option = { label: string; dot?: string; on: boolean; onPress: () => void };

function Segmented({ options, disabled }: { options: Option[]; disabled?: boolean }) {
	return (
		<View className="flex-row gap-1.5 rounded-full bg-muted p-1">
			{options.map((option) => (
				<Pressable
					key={option.label}
					className={option.on ? SEGMENT_ON : SEGMENT_OFF}
					accessibilityRole="radio"
					accessibilityState={{ selected: option.on, disabled }}
					disabled={disabled}
					onPress={option.onPress}
				>
					{option.dot ? <View className={option.dot} /> : null}
					<Text className="font-sans text-[13.5px] text-foreground">{option.label}</Text>
				</Pressable>
			))}
		</View>
	);
}

/**
 * Necesidades | Gustos | Ahorro for a spend, «Para este ciclo» | «Extra» for income. A saved
 * expense only moves between Necesidades and Gustos: the server does not change its kind.
 */
export function Choice({
	movement,
	onChange,
	editing = false,
	disabled,
}: {
	movement: Movement;
	onChange: (movement: Movement) => void;
	editing?: boolean;
	disabled?: boolean;
}) {
	if (movement.kind === "income") {
		if (editing) return null;
		return (
			<Segmented
				disabled={disabled}
				options={[
					{
						label: "Para este ciclo",
						on: movement.extra === null,
						onPress: () => onChange({ ...movement, extra: null }),
					},
					{
						label: "Extra",
						on: movement.extra !== null,
						onPress: () => onChange({ ...movement, extra: movement.extra ?? "other" }),
					},
				]}
			/>
		);
	}
	if (editing && movement.pocket === "savings") return null;
	const pockets: Envelope[] = editing ? ["needs", "wants"] : ENVELOPES;
	return (
		<Segmented
			disabled={disabled}
			options={pockets.map((pocket) => ({
				label: ENVELOPE_LABELS[pocket],
				dot: ENVELOPE_DOT[pocket],
				on: movement.pocket === pocket,
				onPress: () => onChange({ ...movement, pocket }),
			}))}
		/>
	);
}

/** Kind, amount (touch it to correct it), concept and the choice. `disabled` while saving. */
export function MovementCard({
	movement,
	onChange,
	onAmountPress,
	size,
	editing,
	disabled,
}: {
	movement: Movement;
	onChange: (movement: Movement) => void;
	onAmountPress: () => void;
	size: "sheet" | "small";
	editing?: boolean;
	disabled?: boolean;
}) {
	return (
		<View>
			<Eyebrow>{kindLabel(movement)}</Eyebrow>
			<Pressable
				className="mt-1.5 mb-0.5 self-start"
				accessibilityRole="button"
				accessibilityState={{ disabled }}
				disabled={disabled}
				onPress={onAmountPress}
			>
				<AmountText cents={movement.amountCents} size={size} />
			</Pressable>
			<Text className="mt-1 mb-4.5 font-sans text-base text-foreground">{movement.note}</Text>
			<Choice movement={movement} onChange={onChange} editing={editing} disabled={disabled} />
		</View>
	);
}

export type Draft = { movement: Movement; error: string | null };

/**
 * The movements waiting for «Guardar». They are saved one by one; the ones that fail stay with
 * their error and the saved ones leave, so trying again never repeats them.
 */
export function useDrafts(onSaved: () => void) {
	const [drafts, setDrafts] = useState<Draft[]>([]);
	const [saving, setSaving] = useState(false);
	const [savedSome, setSavedSome] = useState(false);
	const addExpense = useMutation(api.transactions.addExpense);
	const addSaving = useMutation(api.transactions.addSaving);
	const addIncome = useMutation(api.transactions.addIncome);

	function load(movements: Movement[]) {
		setDrafts(movements.map((movement) => ({ movement, error: null })));
		setSavedSome(false);
	}

	function change(index: number, movement: Movement) {
		setDrafts(drafts.map((draft, at) => (at === index ? { movement, error: null } : draft)));
	}

	function send(movement: Movement, amountCents: number) {
		const { note } = movement;
		if (movement.kind === "income") {
			const extra = movement.extra ? { type: movement.extra, toSavings: false } : undefined;
			// «Para este ciclo» is this cycle also in its last days, when the server would move it to the
			// next one. An extra always stays in this cycle.
			return addIncome({ amountCents, note, extra, forNextCycle: false });
		}
		// Without a goal it is free savings.
		if (movement.pocket === "savings") return addSaving({ amountCents, note });
		return addExpense({ amountCents, envelope: movement.pocket, note });
	}

	const save = useOneAtATime(async () => {
		const ready = drafts.flatMap(({ movement }) =>
			movement.amountCents === null ? [] : [{ movement, amountCents: movement.amountCents }],
		);
		if (ready.length < drafts.length) {
			setDrafts(
				drafts.map((draft) =>
					draft.movement.amountCents === null ? { ...draft, error: NO_AMOUNT } : draft,
				),
			);
			return;
		}
		setSaving(true);
		const failed: Draft[] = [];
		for (const { movement, amountCents } of ready) {
			try {
				await send(movement, amountCents);
			} catch (caught) {
				failed.push({ movement, error: errorText(caught) });
			}
		}
		setSaving(false);
		setDrafts(failed);
		if (failed.length < ready.length) setSavedSome(true);
		if (failed.length === 0) {
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
			onSaved();
		}
	});

	return { drafts, load, change, save, saving, savedSome };
}

function rowDetail(movement: Movement) {
	if (movement.kind === "income") {
		return {
			dot: "size-2 rounded-full bg-success",
			label: movement.extra ? "Ingreso · Extra" : "Ingreso",
		};
	}
	return { dot: ENVELOPE_DOT[movement.pocket], label: ENVELOPE_LABELS[movement.pocket] };
}

function DraftRow({ movement, onPress }: { movement: Movement; onPress?: () => void }) {
	const detail = rowDetail(movement);
	const amount = movement.amountCents;
	return (
		<Row
			name={movement.note || kindLabel(movement)}
			detail={
				<>
					<View className={detail.dot} />
					<RowDetail>{detail.label}</RowDetail>
				</>
			}
			value={
				<>
					{amount === null ? (
						<RowValue tone="empty">{money(0)}</RowValue>
					) : movement.kind === "income" ? (
						<RowValue tone="income">+ {money(amount)}</RowValue>
					) : (
						<RowValue>{money(amount)}</RowValue>
					)}
					<Chevron />
				</>
			}
			onPress={onPress}
		/>
	);
}

/**
 * What the interpreter understood, waiting for «Guardar». One movement shows its card; several
 * show a row each and the total of what goes out (income is not added). `onRepeat` only comes
 * with the voice. While saving nothing can be changed: what is sent is what is shown.
 */
export function Confirm({
	drafts,
	quote,
	saving,
	size,
	onChange,
	onCorrect,
	onSave,
	onRepeat,
}: {
	drafts: Draft[];
	quote?: string;
	saving: boolean;
	size: "sheet" | "small";
	onChange: (index: number, movement: Movement) => void;
	onCorrect: (index: number) => void;
	onSave: () => void;
	onRepeat?: () => void;
}) {
	const [only] = drafts;
	if (drafts.length === 1 && only) {
		return (
			<View>
				<MovementCard
					movement={only.movement}
					size={size}
					disabled={saving}
					onChange={(movement) => onChange(0, movement)}
					onAmountPress={() => onCorrect(0)}
				/>
				{only.error ? (
					<View className="mt-3">
						<ErrorText>{only.error}</ErrorText>
					</View>
				) : null}
				<View className="mt-4.5 gap-1">
					<Button label="Guardar" variant="primary" disabled={saving} onPress={onSave} />
					{onRepeat ? (
						<Button label="Repetir" variant="text" disabled={saving} onPress={onRepeat} />
					) : null}
				</View>
			</View>
		);
	}
	const total = drafts.reduce(
		(sum, { movement }) => (movement.kind === "income" ? sum : sum + (movement.amountCents ?? 0)),
		0,
	);
	return (
		<View>
			{quote ? (
				<Text className="mt-0.5 mb-2.5 font-display text-[19px] leading-[26px] text-foreground">
					«{quote}»
				</Text>
			) : null}
			<ScrollView className="max-h-[320px]" nestedScrollEnabled>
				{drafts.map((draft, index) => (
					<View key={index}>
						<DraftRow
							movement={draft.movement}
							onPress={saving ? undefined : () => onCorrect(index)}
						/>
						{draft.error ? <ErrorText>{draft.error}</ErrorText> : null}
					</View>
				))}
			</ScrollView>
			<View className="flex-row justify-between pt-3">
				<Text className="font-sans text-[15px] text-muted-foreground">Total</Text>
				<Text className="font-sans text-[15px] text-foreground tabular-nums">{money(total)}</Text>
			</View>
			<View className="mt-4.5 gap-1">
				<Button label="Guardar todo" variant="primary" disabled={saving} onPress={onSave} />
				{onRepeat ? (
					<Button label="Repetir" variant="text" disabled={saving} onPress={onRepeat} />
				) : null}
			</View>
		</View>
	);
}
