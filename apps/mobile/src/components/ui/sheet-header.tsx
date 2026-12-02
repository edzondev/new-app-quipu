import { Text, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import Xmark from "reicon-react-native/icons/Xmark";
import { PressableScale } from "@/components/ui/pressable-scale";
import { exit, fadeIn } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";

/**
 * A sheet closes by dragging it, tapping the veil or going back; `onClose` adds the ✕ (48 dp) at the end.
 * A new title fades in over the old one.
 */
export function SheetHeader({
	title,
	sub,
	onClose,
}: {
	title: string;
	sub?: string;
	onClose?: () => void;
}) {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View className="min-h-12 flex-row items-start gap-1">
			<LayoutAnimationConfig skipEntering>
				<Animated.View
					key={`${title}-${sub}`}
					entering={fadeIn}
					exiting={exit}
					className="min-w-0 flex-1 justify-center self-center"
				>
					<Text className="text-2xl font-semibold text-foreground">{title}</Text>
					{sub ? (
						<Text className="mt-1 text-[13px] leading-[19px] text-muted-foreground">{sub}</Text>
					) : null}
				</Animated.View>
			</LayoutAnimationConfig>
			{onClose ? (
				<PressableScale
					accessibilityRole="button"
					accessibilityLabel="Cerrar"
					onPress={onClose}
					className="-mr-3 size-12 shrink-0 items-center justify-center rounded-full"
				>
					<Xmark size={20} color={foreground} />
				</PressableScale>
			) : null}
		</View>
	);
}
