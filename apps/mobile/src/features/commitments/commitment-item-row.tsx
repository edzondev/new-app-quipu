import type { Space } from "@/features/household/space";
import { BackToRule } from "./back-to-rule";
import { CommitmentRow } from "./commitment-row";
import { backToRuleLabel, type CommitmentItem, payLabel } from "./commitments";

/** A commitment of the list: opens its form (or its payment when paid), with «Pagar» and «Volver al…» under it. */
export function CommitmentItemRow({
	space,
	item,
	line,
	onOpenPayment,
	onOpenForm,
}: {
	space: Space;
	item: CommitmentItem;
	line: string;
	onOpenPayment: (kind: "pay" | "paid") => void;
	onOpenForm: () => void;
}) {
	const pay = payLabel(item);
	const backTo = backToRuleLabel(item);

	return (
		<CommitmentRow
			name={item.name}
			amountCents={item.amountCents}
			line={line}
			status={item.status}
			onPress={() => (item.status === "paid" ? onOpenPayment("paid") : onOpenForm())}
			testID={`commitment-row-${item.id}`}
			pay={
				pay
					? {
							label: pay,
							onPress: () => onOpenPayment("pay"),
							testID: `commitment-pay-${item.id}`,
						}
					: null
			}
			below={backTo ? <BackToRule space={space} item={item} label={backTo} /> : null}
		/>
	);
}
