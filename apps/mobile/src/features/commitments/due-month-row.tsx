import { dueMonthTitle } from "@quipu/backend/shared/commitments";
import { DayRow } from "@/features/cycle/day-row";
import { type CommitmentItem, dueDay } from "./commitments";

/** «Este mes vence… › Día 28», only for a monthly: it opens the days of the charge's month. */
export function DueMonthRow({
	item,
	today,
	onPress,
}: {
	item: CommitmentItem;
	today: string;
	onPress: () => void;
}) {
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
