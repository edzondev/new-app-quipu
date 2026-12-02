import { router } from "expo-router";
import { Text, View } from "react-native";
import AngleRight from "reicon-react-native/icons/AngleRight";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useThemeColor } from "@/lib/use-theme-color";

/** C2c: the pay is late. An amber dot means pending, not an error; «Registrar sueldo» opens Ingreso · Para este ciclo. */
export function PayLateLine() {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View testID="home-pay-late" className="mt-1 min-h-12 flex-row items-center gap-2.5">
			<View className="size-2 shrink-0 rounded-full bg-warning" />
			<Text className="min-w-0 flex-1 text-[13px] font-medium text-foreground">
				Tu sueldo aún no llega.
			</Text>
			<PressableScale
				accessibilityRole="button"
				testID="home-pay-late-register"
				onPress={() => router.push("/register?kind=income")}
				className="-mr-3 h-12 flex-row items-center gap-0.5 rounded-full pr-2.5 pl-3"
			>
				<Text className="text-[13px] font-semibold text-foreground">Registrar sueldo</Text>
				<AngleRight size={14} color={foreground} />
			</PressableScale>
		</View>
	);
}
