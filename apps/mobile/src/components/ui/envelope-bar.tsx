import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withDelay,
	withTiming,
} from "react-native-reanimated";
import { easeOut } from "@/lib/motion";

/**
 * The 6 dp bar of an envelope. It fills from the left in 300 ms, each bar 40 ms after the one above
 * (`index`), and again when `percent` changes.
 */
export function EnvelopeBar({
	percent,
	colorClassName,
	index = 0,
}: {
	percent: number;
	colorClassName: string;
	index?: number;
}) {
	const fill = useSharedValue(0);
	const style = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.get() }] }));

	useEffect(() => {
		fill.set(withDelay(index * 40, withTiming(percent / 100, { duration: 300, easing: easeOut })));
	}, [fill, percent, index]);

	return (
		<View className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
			<Animated.View
				className={`h-full rounded-full ${colorClassName}`}
				style={[{ transformOrigin: "left center" }, style]}
			/>
		</View>
	);
}
