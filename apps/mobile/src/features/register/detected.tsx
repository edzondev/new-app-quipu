// What a bank's notice opens: the movement it read, to confirm or fix. Nothing is saved before
// «Guardar», and it is saved with the day of the notice.
import { getLimaDate } from "@quipu/backend/shared/format";
import { useStore } from "@tanstack/react-form";
import { useState } from "react";
import { Text, View } from "react-native";
import { ago, bankLook, type Detection, forgetDetection } from "@/features/detection";
import { amountSchema, amountText, parseCents } from "@/lib/amount";
import type { Envelope } from "@/lib/budget";
import { saveForm, useAppForm } from "@/lib/form";
import { Eyebrow, Help, SheetActions, TextButton } from "@/lib/ui";
import { IncomeType, spendNotice, useNote } from "./confirm";

// The design opens a spend in Gustos; the person moves it if it is a need.
const FIRST_ENVELOPE: Envelope = "wants";

export function DetectedSheet({
	id,
	detection,
	onClose,
}: {
	id: string;
	detection: Detection;
	onClose: () => void;
}) {
	const note = useNote();
	const income = detection.kind === "income";
	const look = bankLook(detection.packageName, detection.bank);
	const [now] = useState(Date.now);
	// Yape and Plin: money someone sent, not pay for the cycle.
	const [type, setType] = useState<"cycle" | "extra">("extra");
	const form = useAppForm({
		defaultValues: {
			amount: amountText(detection.cents),
			concept: (detection.merchant ?? "").slice(0, 40),
			envelope: FIRST_ENVELOPE,
		},
		onSubmit: async ({ value: { amount, concept, envelope }, formApi }) => {
			const amountCents = parseCents(amount) ?? 0;
			// A phone clock a little ahead must not date it tomorrow.
			const date = getLimaDate(new Date(Math.min(detection.at, Date.now())));
			await saveForm(formApi, "amount", async () => {
				if (income) {
					const extra = type === "extra" ? "other" : null;
					await note(
						[{ kind: "income", amountCents, note: concept, extra }],
						"Ingreso guardado",
						date,
					);
				} else {
					await note(
						[{ kind: "spend", envelope, amountCents, note: concept }],
						spendNotice(amountCents, envelope),
						date,
					);
				}
				await forgetDetection(id);
				onClose();
			});
		},
	});
	const cents = useStore(form.store, (state) => parseCents(state.values.amount)) ?? 0;

	async function discard() {
		await forgetDetection(id);
		onClose();
	}

	return (
		<View className="flex-1">
			<View className="mb-2 flex-row items-center gap-2">
				<View className={look.smallBadge}>
					<Text className="font-sans-semibold text-xs text-primary-foreground">{look.letter}</Text>
				</View>
				<Text className="font-sans-semibold text-[13px] text-foreground-soft">
					{detection.bank} · {ago(detection.at, now)}
				</Text>
			</View>
			{income ? (
				<View className="mb-1.5">
					<Eyebrow>Ingreso</Eyebrow>
				</View>
			) : null}
			<form.AppField name="amount" validators={{ onSubmit: amountSchema }}>
				{(field) => <field.AmountField />}
			</form.AppField>
			<form.AppField name="concept">
				{(field) => <field.ConceptField placeholder={income ? "Ingreso" : "Gasto"} />}
			</form.AppField>
			{income ? (
				<IncomeType value={type} onChange={setType} cents={cents} />
			) : (
				<>
					<form.AppField name="envelope">{(field) => <field.EnvelopeField />}</form.AppField>
					<View className="mt-3">
						<Help>
							Se anota con la fecha del aviso. Corrige el monto o el nombre si hace falta.
						</Help>
					</View>
				</>
			)}
			<SheetActions>
				<form.AppForm>
					<form.SubmitButton label="Guardar" />
				</form.AppForm>
				<TextButton label="Descartar" onPress={() => void discard()} />
			</SheetActions>
		</View>
	);
}
