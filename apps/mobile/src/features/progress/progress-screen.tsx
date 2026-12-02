import { ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { EmptyHousehold } from "@/features/household/empty-household";
import { useSpace } from "@/features/household/space-context";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { LOAD_ERROR } from "./progress";
import { ProgressBody } from "./progress-body";
import { RowsSkeleton } from "./rows-skeleton";

export function ProgressScreen() {
	const insets = useSafeAreaInsets();
	const { space, needsHousehold } = useSpace();
	const today = useLimaDate();

	return (
		<ScrollView
			className="flex-1 bg-background"
			contentContainerClassName="grow px-6"
			contentContainerStyle={{
				paddingTop: insets.top + 22,
				paddingBottom: insets.bottom + TAB_BAR_SPACE,
			}}
		>
			<Text className="text-3xl font-semibold text-foreground">Progreso</Text>
			{needsHousehold ? (
				<EmptyHousehold />
			) : (
				// key: another space starts again from its first page.
				<LoadBoundary key={space} message={LOAD_ERROR} fallback={<RowsSkeleton />}>
					<ProgressBody space={space} today={today} />
				</LoadBoundary>
			)}
		</ScrollView>
	);
}
