import { formatCents } from "@quipu/backend/shared/budget";
import { addDays, formatWeekdayDay } from "@quipu/backend/shared/dates";
import { Text, View } from "react-native";
import { Avatar } from "@/components/ui/avatar";
import { SheetHeader } from "@/components/ui/sheet-header";
import { movementText, type Row } from "./movement-rows";

/** J14: a gasto or ingreso of the other person. Only its author changes it, so there are no buttons. */
export function ReadOnlyMovement({ row, today }: { row: Row; today: string }) {
	// The author goes below, with its avatar.
	const { name, detail } = movementText({ ...row, who: null }, null);
	// «hoy, sáb 24 oct», like the design.
	const when = row.date === today ? "hoy, " : row.date === addDays(today, -1) ? "ayer, " : "";
	const day = when + formatWeekdayDay(row.date);

	return (
		<View testID="movement-readonly-sheet">
			<SheetHeader title={name} sub={[detail, day].filter(Boolean).join(" · ")} />
			<Text className="mt-3 font-mono text-[34px] leading-10 text-foreground">
				S/ {formatCents(row.amountCents)}
			</Text>
			{row.who ? (
				<View className="mt-5 flex-row items-center gap-2.5">
					<Avatar name={row.who} />
					<Text className="min-w-0 flex-1 text-[15px] text-foreground" numberOfLines={2}>
						Lo anotó {row.who}
					</Text>
				</View>
			) : null}
		</View>
	);
}
