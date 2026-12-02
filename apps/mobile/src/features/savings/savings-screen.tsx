import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SkeletonGroup } from "@/components/ui/skeleton";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSpace } from "@/features/household/space-context";
import { SpaceGate } from "@/features/household/space-gate";
import { SavingsBody } from "./savings-body";

export function SavingsScreen() {
	const insets = useSafeAreaInsets();
	const { space } = useSpace();
	const today = useLimaDate();

	return (
		<View className="flex-1 bg-background">
			<View className="flex-1 px-6" style={{ paddingTop: insets.top + 22 }}>
				<Text className="text-3xl font-semibold text-foreground">Ahorros</Text>
				<Text className="mt-1 text-[13px] text-muted-foreground">
					Lo que separas hoy cuida tu mes de mañana.
				</Text>
				<SpaceGate>
					<LoadBoundary
						message="No pudimos cargar tus ahorros."
						fallback={<SkeletonGroup className="gap-3.5 pt-3.5" blocks={["h-9", "h-44", "h-24"]} />}
					>
						{/* A new space or day remounts the body: an open sheet never writes to the wrong one. */}
						<SavingsBody key={`${space}-${today}`} space={space} today={today} />
					</LoadBoundary>
				</SpaceGate>
			</View>
		</View>
	);
}
