import {
	type Envelope,
	formatCents,
	hasTooManyDecimals,
	toCents,
} from "@quipu/backend/shared/budget";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { FullScreenForm } from "@/components/ui/full-screen-form";
import { Segmented } from "@/components/ui/segmented";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import type { DetectedDraft } from "@/features/detection/params";
import type { Home } from "@/features/home/today-spend";
import type { Household, Space } from "@/features/household/space";
import type { Row } from "@/features/movements/movement-rows";
import { hasChanges } from "@/lib/has-changes";
import { AmountInput } from "./amount-input";
import { AporteFields } from "./aporte-fields";
import { DeleteFlow } from "./delete-flow";
import { ExpenseEnvelopes } from "./expense-envelopes";
import { IncomeFields } from "./income-fields";
import { NoteField } from "./note-field";
import {
	canAddEarlySalary,
	canSaveAmount,
	contributionTodayLine,
	cycleChoices,
	EXPENSE_ENVELOPES,
	type ExpenseEnvelope,
	expenseTodayLine,
	formTitle,
	type IncomeDraft,
	INITIAL_INCOME,
	initialKind,
	KIND_LABELS,
	kindOptions,
	NOUNS,
	submitLabel,
} from "./register";
import { type SaveValues, useMovementActions } from "./use-movement-actions";

export function RegisterForm({
	space,
	home,
	household,
	today,
	detected,
	editing,
	onClose,
}: {
	space: Space;
	/** Both are undefined while they load: the form is usable meanwhile and fills in when they arrive. */
	home: Home | undefined;
	/** Null without a Nuestro espacio: there is no «Aporte» then. Nor in it: an aporte leaves Personal. */
	household: Household | null | undefined;
	today: string;
	detected: DetectedDraft | null;
	editing: Row | null;
	onClose: () => void;
}) {
	const [kind, setKind] = useState(initialKind(editing, detected));
	const [amount, setAmount] = useState(
		editing ? formatCents(editing.amountCents) : detected?.cents ? formatCents(detected.cents) : "",
	);
	const [note, setNote] = useState(editing?.note ?? detected?.merchant ?? "");
	const [envelope, setEnvelope] = useState<ExpenseEnvelope>(
		EXPENSE_ENVELOPES.find((name) => name === editing?.envelope) ?? "needs",
	);
	const [toEnvelope, setToEnvelope] = useState<Envelope>(editing?.toEnvelope ?? "needs");
	const [income, setIncome] = useState<IncomeDraft>(INITIAL_INCOME);
	const [deleting, setDeleting] = useState(false);
	const actions = useMovementActions(space);
	const amountCents = toCents(amount);
	const tooManyDecimals = hasTooManyDecimals(amount);
	const draft = { kind, amount, note, envelope, toEnvelope, income };
	// The first render's draft: what the form opened with.
	const [initial] = useState(draft);
	const changed = hasChanges(initial, draft);

	const kinds = kindOptions(space === "personal" && Boolean(household));
	const isNewIncome = kind === "income" && !editing;
	const cycles =
		home &&
		canAddEarlySalary({ isNew: isNewIncome, extra: income.extra, earlyWindow: home.earlyWindow })
			? cycleChoices(home.endDate)
			: null;
	// An older expense moves the free money but not what was spent today.
	const change = {
		amountCents,
		originalCents: editing?.amountCents ?? 0,
		countsToday: !editing || editing.date === today,
	};
	const expenseLine =
		home && kind === "expense" ? expenseTodayLine(home, change, space === "household") : null;
	const aporteLine =
		home && kind === "contribution"
			? contributionTodayLine(home, { ...change, countsToday: false })
			: null;

	function succeeded() {
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
		onClose();
	}

	async function save() {
		// Without Plus an aporte is not saved: the person is taken to the offer, like the web.
		if (kind === "contribution" && household?.plus.active === false) {
			router.replace("/plus?feature=space");
			return;
		}
		const trimmed = note.trim() || undefined;
		const id = editing?.id;
		const values: SaveValues =
			kind === "expense"
				? { kind, id, amountCents, envelope, note: trimmed }
				: kind === "income"
					? {
							kind,
							id,
							amountCents,
							note: trimmed,
							extra: income.extra ?? undefined,
							forNextCycle: cycles ? income.forNextCycle : undefined,
						}
					: // The aporte has no concept in the design: an edit keeps the one it had.
						{ kind, id, amountCents, envelope, toEnvelope, note: editing?.note ?? undefined };
		if (await actions.save(values)) succeeded();
	}

	async function remove() {
		if (editing && (await actions.remove(kind, editing.id))) succeeded();
	}

	return (
		<FullScreenForm
			title={formTitle(detected, editing)}
			sub={detected?.bank}
			changed={changed}
			onClose={onClose}
			closeTestID="register-close"
			footer={
				<Button
					label={submitLabel({ editing, kind, cycles, income })}
					loading={actions.pending}
					// A new income waits for the cycle: its window decides whether the cycle is asked.
					disabled={
						!canSaveAmount(amountCents) || (isNewIncome && !home) || (editing !== null && !changed)
					}
					onPress={() => void save()}
					testID="register-save"
				/>
			}
		>
			{editing ? null : (
				<View className="mt-2.5">
					<Segmented
						options={kinds.map((name) => KIND_LABELS[name])}
						selectedIndex={kinds.indexOf(kind)}
						onChange={(index) => setKind(kinds[index])}
						// «Aporte», third and only in Nuestro espacio, has no id yet.
						optionTestIDs={["register-kind-expense", "register-kind-income"]}
					/>
				</View>
			)}

			<AmountInput value={amount} onChange={setAmount} tooManyDecimals={tooManyDecimals} />

			{kind === "contribution" ? null : (
				<NoteField
					value={note}
					onChange={setNote}
					placeholder={kind === "expense" ? "Ej. almuerzo" : "Ej. pago de cliente"}
				/>
			)}

			{kind === "expense" ? (
				<ExpenseEnvelopes
					home={home}
					envelope={envelope}
					line={expenseLine}
					onChange={setEnvelope}
				/>
			) : null}

			{isNewIncome && home ? (
				<IncomeFields
					home={home}
					amountCents={amountCents}
					income={income}
					cycles={cycles}
					onChange={(patch) => setIncome((current) => ({ ...current, ...patch }))}
				/>
			) : null}

			{kind === "contribution" ? (
				<AporteFields
					from={envelope}
					to={toEnvelope}
					line={aporteLine}
					onFromChange={setEnvelope}
					onToChange={setToEnvelope}
				/>
			) : null}

			<FieldError className="mt-3.5">{actions.error}</FieldError>

			{editing ? (
				<>
					<WarningTextButton
						label={`Eliminar ${NOUNS[kind]}`}
						testID="register-delete"
						onPress={() => setDeleting(true)}
					/>
					<BottomSheet isPresented={deleting} onDismiss={() => setDeleting(false)}>
						<DeleteFlow
							row={editing}
							kind={kind}
							pending={actions.pending}
							error={actions.error}
							onCancel={() => setDeleting(false)}
							onConfirm={() => void remove()}
						/>
					</BottomSheet>
				</>
			) : null}
		</FullScreenForm>
	);
}
