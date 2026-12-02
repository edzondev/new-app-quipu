import { router } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Plus from "reicon-react-native/icons/Plus";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useSpace } from "@/features/household/space-context";
import { useThemeColor } from "@/lib/use-theme-color";
import { FAB_PLUS_SIZE, FLOATING_ACTIONS_OFFSET } from "./tab-bar";

export function FloatingActions() {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const { space, needsHousehold, readOnly } = useSpace();

	// J1: Nuestro espacio does not exist yet, so it has no envelopes to write to.
	if (needsHousehold) return null;

	return (
		<View
			pointerEvents="box-none"
			className="absolute right-4"
			style={{ bottom: insets.bottom + FLOATING_ACTIONS_OFFSET }}
		>
			<PressableScale
				accessibilityRole="button"
				accessibilityLabel="Escribir gasto"
				accessibilityState={{ disabled: readOnly }}
				disabled={readOnly}
				onPress={() => router.push({ pathname: "/register", params: { space } })}
				className={`items-center justify-center rounded-full bg-popover ${readOnly ? "opacity-40" : ""}`}
				style={{
					width: FAB_PLUS_SIZE,
					height: FAB_PLUS_SIZE,
					shadowColor: foreground,
					shadowOffset: { width: 0, height: 6 },
					shadowOpacity: 0.12,
					shadowRadius: 8,
					elevation: 4,
				}}
			>
				<Plus size={20} color={foreground} />
			</PressableScale>
		</View>
	);
}
