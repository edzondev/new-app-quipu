import type { api } from "@quipu/backend/convex/_generated/api";
import {
	ENVELOPE_LABELS,
	formatCents,
	hasTooManyDecimals,
	TOO_MANY_DECIMALS,
	toCents,
} from "@quipu/backend/shared/budget";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { SheetHeader } from "@/components/ui/sheet-header";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import { MoneyField } from "@/features/onboarding/money-field";
import { canSaveAmount } from "@/features/register/register";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { paidBeforeLine, payHeading } from "./commitments";
import { useCommitmentActions } from "./use-commitment-actions";

type Space = "personal" | "household";
type Item = FunctionReturnType<typeof api.commitments.list>["items"][number];

function ErrorLine({ error }: { error: string | null }) {
	if (!error) return null;
	return (
		<Text accessibilityRole="alert" className="mt-3 text-[13px] text-warning-foreground">
			{error}
		</Text>
	);
}

/** The web's confirmation, in the same sheet like D4. */
export function RemoveConfirm({
	space,
	item,
	onCancel,
	onDone,
}: {
	space: Space;
	item: Item;
	onCancel: () => void;
	onDone: () => void;
}) {
	const actions = useCommitmentActions(space);

	async function remove() {
		if (await actions.run({ kind: "remove", id: item.id })) onDone();
	}

	return (
		<View>
			<Text className="text-[28px] leading-8 font-semibold text-foreground">
				¿Borrar el compromiso?
			</Text>
			<Text className="mt-2 text-sm leading-5 text-muted-foreground">
				«{item.name}» deja de reservar dinero. Los pagos que ya hiciste se quedan en Movimientos.
			</Text>
			<ErrorLine error={actions.error} />
			<View className="mt-6 mb-2 gap-2">
				<Button
					label="Borrar compromiso"
					variant="warning"
					loading={actions.pending}
					onPress={() => void remove()}
					testID="commitment-delete-confirm"
				/>
				<Button
					label="Mantener compromiso"
					testID="commitment-delete-keep"
					variant="secondary"
					disabled={actions.pending}
					onPress={onCancel}
				/>
			</View>
		</View>
	);
}

type PaidItem = Extract<Item, { status: "paid" }>;

/** A paid commitment cannot be edited (the web hides «Editar»): it shows as it is, with its actions. */
export function PaidSheet({
	space,
	item,
	today,
	onDone,
}: {
	space: "personal" | "household";
	item: PaidItem;
	today: string;
	onDone: () => void;
}) {
	const [removing, setRemoving] = useState(false);

	if (removing) {
		return (
			<RemoveConfirm
				space={space}
				item={item}
				onCancel={() => setRemoving(false)}
				onDone={onDone}
			/>
		);
	}

	return (
		<View>
			<SheetHeader title={item.name} sub={paidBeforeLine(item, today)} />
			<Text className="mt-2 font-mono text-[34px] tracking-tight text-foreground">
				S/ {formatCents(item.amountCents)}
			</Text>
			<View className="my-2">
				<WarningTextButton label="Borrar compromiso" onPress={() => setRemoving(true)} />
			</View>
		</View>
	);
}

/** F3: the amount comes filled and can change, like the web; the payment is a movement in its envelope. */
export function PaySheet({
	space,
	item,
	today,
	onDone,
}: {
	space: "personal" | "household";
	item: Item;
	today: string;
	onDone: () => void;
}) {
	const [amount, setAmount] = useState(formatCents(item.amountCents));
	const actions = useCommitmentActions(space);
	const amountCents = toCents(amount);
	const tooManyDecimals = hasTooManyDecimals(amount);

	async function pay() {
		if (await actions.run({ kind: "pay", id: item.id, amountCents })) onDone();
	}

	return (
		<View>
			<SheetHeader title="Marcar pagado" sub={payHeading(item, today)} />
			<Text className="mt-2.5 text-[13px] text-muted-foreground">Monto pagado</Text>
			<MoneyField
				large
				label="Monto pagado"
				testID="commitment-pay-amount"
				value={amount}
				onChange={setAmount}
				invalid={tooManyDecimals}
			/>
			<FieldError>{tooManyDecimals ? TOO_MANY_DECIMALS : undefined}</FieldError>
			<View className="mt-4 flex-row items-start gap-2.5">
				<View className={`mt-1.5 size-2 shrink-0 rounded-full ${ENVELOPE_DOT[item.envelope]}`} />
				<Text className="min-w-0 flex-1 text-[13px] leading-[19px] text-muted-foreground">
					Se registra un movimiento en {ENVELOPE_LABELS[item.envelope]}.
				</Text>
			</View>
			{actions.error ? (
				<Text accessibilityRole="alert" className="mt-3.5 text-[13px] text-warning-foreground">
					{actions.error}
				</Text>
			) : null}
			<View className="mt-[18px] mb-2">
				<Button
					label="Marcar pagado"
					loading={actions.pending}
					disabled={!canSaveAmount(amountCents)}
					onPress={() => void pay()}
					testID="commitment-pay-confirm"
				/>
			</View>
		</View>
	);
}
