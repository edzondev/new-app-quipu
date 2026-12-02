import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SkeletonGroup } from "@/components/ui/skeleton";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSpace } from "@/features/household/space-context";
import { SpaceGate } from "@/features/household/space-gate";
import { CommitmentsBody } from "./commitments-body";

export function CommitmentsScreen() {
	const insets = useSafeAreaInsets();
	const { space } = useSpace();
	const today = useLimaDate();

	return (
		<View className="flex-1 bg-background px-6" style={{ paddingTop: insets.top + 22 }}>
			<Text className="text-3xl font-semibold text-foreground">Compromisos</Text>
			<SpaceGate>
				<LoadBoundary
					message="No pudimos cargar tus compromisos."
					fallback={
						<SkeletonGroup
							className="gap-3.5 pt-3.5"
							blocks={["h-4 w-56", "h-10 w-40", "h-14", "h-14", "h-14"]}
						/>
					}
				>
					{/* A new space or day remounts the body: an open sheet never writes to the wrong one. */}
					<CommitmentsBody key={`${space}-${today}`} space={space} today={today} />
				</LoadBoundary>
			</SpaceGate>
		</View>
	);
}
