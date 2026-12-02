import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";

export function CommitmentsEmpty({ onAdd }: { onAdd: () => void }) {
	const insets = useSafeAreaInsets();

	return (
		<View
			className="flex-1 justify-center"
			style={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}
		>
			<Text className="text-[26px] leading-tight font-semibold text-foreground">
				Sin compromisos.
			</Text>
			<Text className="mt-2.5 text-sm text-muted-foreground">
				Añade tus pagos fijos y Quipu los reserva por ti.
			</Text>
			<View className="mt-4 self-start">
				<Button label="Añadir compromiso" testID="commitments-add" onPress={onAdd} />
			</View>
		</View>
	);
}
