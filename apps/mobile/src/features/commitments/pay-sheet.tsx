import {
	ENVELOPE_LABELS,
	formatCents,
	hasTooManyDecimals,
	TOO_MANY_DECIMALS,
	toCents,
} from "@quipu/backend/shared/budget";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { SheetHeader } from "@/components/ui/sheet-header";
import type { Space } from "@/features/household/space";
import { canSaveAmount } from "@/features/register/register";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { type CommitmentItem, payHeading } from "./commitments";
import { useCommitmentActions } from "./use-commitment-actions";

/** F3: the amount comes filled and can change, like the web; the payment is a movement in its envelope. */
export function PaySheet({
	space,
	item,
	today,
	onDone,
}: {
	space: Space;
	item: CommitmentItem;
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
			<FieldError className="mt-3.5">{actions.error}</FieldError>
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
