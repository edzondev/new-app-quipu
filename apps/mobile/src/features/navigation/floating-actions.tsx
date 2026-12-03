import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Plus from "reicon-react-native/icons/Plus";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useSpace } from "@/features/household/space-context";
import { useThemeColor } from "@/lib/use-theme-color";
import { FAB_PLUS_SIZE, FLOATING_ACTIONS_OFFSET } from "./tab-bar";

/** The «+» (48 dp) over the tab bar. The microphone of the design joins it with Voz. */
export function FloatingActions() {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const shadow = useThemeColor("--color-shadow");
	const { space, needsHousehold, readOnly } = useSpace();

	// J1: Nuestro espacio does not exist yet, so it has no envelopes to write to.
	if (needsHousehold) return null;

	return (
		<View
			pointerEvents="box-none"
			className="absolute right-5"
			style={{ bottom: insets.bottom + FLOATING_ACTIONS_OFFSET }}
		>
			<PressableScale
				accessibilityRole="button"
				accessibilityLabel="Escribir gasto"
				accessibilityState={{ disabled: readOnly }}
				disabled={readOnly}
				scale={0.94}
				onPress={() => {
					void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key);
					router.push({ pathname: "/register", params: { space } });
				}}
				className={`items-center justify-center rounded-full border border-border bg-popover ${readOnly ? "opacity-40" : ""}`}
				style={{
					width: FAB_PLUS_SIZE,
					height: FAB_PLUS_SIZE,
					shadowColor: shadow,
					shadowOffset: { width: 0, height: 8 },
					shadowOpacity: 0.3,
					shadowRadius: 9,
					elevation: 6,
				}}
			>
				<Plus size={20} color={foreground} />
			</PressableScale>
		</View>
	);
}
