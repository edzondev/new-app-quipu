import { Text, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { exit, fadeIn } from "@/lib/motion";

/** A sheet closes with its gesture, so the header has no close button. A new title fades in over the old one. */
export function SheetHeader({ title, sub }: { title: string; sub?: string }) {
	return (
		<View className="min-h-11 flex-row items-center gap-1">
			<LayoutAnimationConfig skipEntering>
				<Animated.View
					key={`${title}-${sub}`}
					entering={fadeIn}
					exiting={exit}
					className="min-w-0 flex-1 justify-center"
				>
					<Text className="text-2xl font-semibold text-foreground">{title}</Text>
					{sub ? (
						<Text className="mt-1 text-[13px] leading-[19px] text-muted-foreground">{sub}</Text>
					) : null}
				</Animated.View>
			</LayoutAnimationConfig>
		</View>
	);
}
