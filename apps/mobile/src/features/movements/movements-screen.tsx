import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSpace } from "@/features/household/space-context";
import { SpaceGate } from "@/features/household/space-gate";
import { HouseholdMovements } from "./household-movements";
import { MovementsView } from "./movements-view";

function MovementsContent() {
	const { space } = useSpace();
	const today = useLimaDate();

	if (space === "household") return <HouseholdMovements today={today} />;
	return <MovementsView space={space} today={today} />;
}

export function MovementsScreen() {
	const insets = useSafeAreaInsets();

	return (
		<View className="flex-1 bg-background px-6" style={{ paddingTop: insets.top + 22 }}>
			<Text className="text-3xl font-semibold text-foreground">Movimientos</Text>
			<SpaceGate>
				<MovementsContent />
			</SpaceGate>
		</View>
	);
}
