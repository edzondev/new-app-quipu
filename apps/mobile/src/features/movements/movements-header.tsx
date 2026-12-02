import { formatDay } from "@quipu/backend/shared/dates";
import { Text, View } from "react-native";
import { Chips } from "@/components/ui/chips";
import { FILTERS } from "./movement-rows";

/** The cycle's dates and the filter chips above the list. */
export function MovementsHeader({
	startDate,
	endDate,
	filterIndex,
	onFilter,
}: {
	startDate: string;
	endDate: string;
	filterIndex: number;
	onFilter: (index: number) => void;
}) {
	return (
		<View>
			<Text className="mt-3.5 text-center font-mono text-[15px] text-foreground">
				{formatDay(startDate)} – {formatDay(endDate)}
			</Text>
			<View className="mt-3.5">
				<Chips
					options={FILTERS}
					selectedIndex={filterIndex}
					onChange={onFilter}
					optionTestIDs={[
						"movements-filter-all",
						"movements-filter-expense",
						"movements-filter-income",
					]}
				/>
			</View>
		</View>
	);
}
