import { dueMonthText, dueMonthTitle } from "@quipu/backend/shared/commitments";
import { View } from "react-native";
import { FieldError } from "@/components/ui/field";
import { OptionList } from "@/components/ui/option-list";
import { SheetHeader } from "@/components/ui/sheet-header";
import type { Space } from "@/features/household/space";
import { type CommitmentItem, dueDay, monthDayOptions } from "./commitments";
import { useCommitmentActions } from "./use-commitment-actions";

/** Any day of the charge's month, also a past one, like the web's calendar. It saves on the pick. */
export function DueMonthList({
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
