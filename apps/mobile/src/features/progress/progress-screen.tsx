import { ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSpace } from "@/features/household/space-context";
import { SpaceGate } from "@/features/household/space-gate";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { LOAD_ERROR } from "./progress";
import { ProgressBody } from "./progress-body";
import { RowsSkeleton } from "./rows-skeleton";

export function ProgressScreen() {
	const insets = useSafeAreaInsets();
	const { space } = useSpace();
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
			<SpaceGate>
				{/* key: another space starts again from its first page. */}
				<LoadBoundary key={space} message={LOAD_ERROR} fallback={<RowsSkeleton />}>
					<ProgressBody space={space} today={today} />
				</LoadBoundary>
			</SpaceGate>
		</ScrollView>
	);
}
