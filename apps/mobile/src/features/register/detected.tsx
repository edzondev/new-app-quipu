// What a bank's notice opens: the movement it read, to confirm or fix. Nothing is saved before
// «Guardar», and it is saved with the day of the notice. A rule of the person names it and chooses
// its envelope, as when they say it.
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/format";
import { NEED_PLUS } from "@quipu/backend/shared/messages";
import { ruleFor } from "@quipu/backend/shared/rules";
import { useStore } from "@tanstack/react-form";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Text, View } from "react-native";
import { ago, bankLook, type Detection, forgetDetection } from "@/features/detection";
import { amountSchema, amountText, parseCents } from "@/lib/amount";
import type { Envelope } from "@/lib/budget";
import { errorText } from "@/lib/errors";
import { saveForm, useAppForm } from "@/lib/form";
import { Eyebrow, Help, Loading, SheetActions, TextButton } from "@/lib/ui";
import { IncomeType, spendNotice, useNote } from "./confirm";
import type { Movement } from "./movement-rules";

// The design opens a spend in Gustos; the person moves it if it is a need.
const FIRST_ENVELOPE: Envelope = "wants";

type Rule = FunctionReturnType<typeof api.rules.list>[number];

/** `onPlus`: the server only notes a bank's notice with Quipu Plus. */
export function DetectedSheet({
	id,
	detection,
	onClose,
	onPlus,
}: {
	id: string;
	detection: Detection;
	onClose: () => void;
	onPlus: () => void;
}) {
	const rules = useQuery(api.rules.list);
	// What the form opens with depends on the rules: it waits for them.
	if (rules === undefined) return <Loading />;
	const rule = detection.kind === "income" ? undefined : ruleFor(detection.merchant ?? "", rules);
	return (
		<DetectedForm id={id} detection={detection} rule={rule} onClose={onClose} onPlus={onPlus} />
	);
}

/** q-src: the bank's letter, its name and how long ago the notice came. */
export function DetectedSource({ detection }: { detection: Detection }) {
	const look = bankLook(detection.packageName, detection.bank);
	const [now] = useState(Date.now);
	return (
		<View className="mb-2 flex-row items-center gap-2">
			<View className={look.smallBadge}>
				<Text className="font-sans-semibold text-xs text-primary-foreground">{look.letter}</Text>
			</View>
			<Text className="font-sans-semibold text-[13px] text-foreground-soft">
				{detection.bank} · {ago(detection.at, now)}
			</Text>
		</View>
	);
}

function DetectedForm({
	id,
	detection,
	rule,
	onClose,
	onPlus,
}: {
	id: string;
	detection: Detection;
	rule: Rule | undefined;
	onClose: () => void;
	onPlus: () => void;
}) {
	const note = useNote();
	const income = detection.kind === "income";
	// Yape and Plin: money someone sent, not pay for the cycle.
	const [type, setType] = useState<"cycle" | "extra">("extra");
	const form = useAppForm({
		defaultValues: {
			amount: amountText(detection.cents),
			concept: (rule?.note ?? detection.merchant ?? "").slice(0, 40),
			envelope: rule?.envelope ?? FIRST_ENVELOPE,
		},
		onSubmit: async ({ value: { amount, concept, envelope }, formApi }) => {
			const amountCents = parseCents(amount) ?? 0;
			// A phone clock a little ahead must not date it tomorrow.
			const date = getLimaDate(new Date(Math.min(detection.at, Date.now())));
			const [movement, notice]: [Movement, string] = income
				? [
						{
							kind: "income",
							amountCents,
							note: concept,
							extra: type === "extra" ? "other" : null,
						},
						"Ingreso guardado",
					]
				: [
						{ kind: "spend", envelope, amountCents, note: concept },
						spendNotice(amountCents, envelope),
					];
			await saveForm(formApi, "amount", async () => {
				try {
					await note([movement], notice, { date });
				} catch (caught) {
					if (errorText(caught) !== NEED_PLUS) throw caught;
					onPlus();
					return;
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
			<DetectedSource detection={detection} />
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
							{rule
								? `Con tu regla «${rule.match}».`
								: "Se anota con la fecha del aviso. Corrige el monto o el nombre si hace falta."}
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
