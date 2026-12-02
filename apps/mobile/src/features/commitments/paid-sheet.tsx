import { formatCents } from "@quipu/backend/shared/budget";
import { useState } from "react";
import { Text, View } from "react-native";
import { SheetHeader } from "@/components/ui/sheet-header";
import { WarningTextButton } from "@/components/ui/warning-text-button";
import type { Space } from "@/features/household/space";
import { type CommitmentItem, paidBeforeLine } from "./commitments";
import { RemoveConfirm } from "./remove-confirm";

type PaidItem = Extract<CommitmentItem, { status: "paid" }>;

/** A paid commitment cannot be edited (the web hides «Editar»): it shows as it is, with its actions. */
export function PaidSheet({
	space,
	item,
	today,
	onDone,
}: {
	space: Space;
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
