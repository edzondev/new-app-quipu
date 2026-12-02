import { formatPastDay } from "@quipu/backend/shared/dates";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { marginText, type ProgressCycle } from "./progress";

export function CycleSummary({
	cycle,
	today,
	icon,
}: {
	cycle: ProgressCycle;
	today: string;
	icon: ReactNode;
}) {
	const margin = marginText(cycle.marginCents);

	return (
		<View className="min-h-11 flex-row items-center justify-between gap-2.5">
			<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
				<View
					className={`size-2 shrink-0 rounded-full ${cycle.marginCents < 0 ? "bg-warning" : "bg-envelope-savings"}`}
				/>
				<Text
					className="min-w-0 flex-1 text-[15px] font-semibold text-foreground"
					numberOfLines={1}
				>
					{`${formatPastDay(cycle.startDate, today)} – ${formatPastDay(cycle.endDate, today)}`}
				</Text>
			</View>
			<Text className={`shrink-0 text-sm ${margin.className}`}>{margin.text}</Text>
			{icon}
		</View>
	);
}
