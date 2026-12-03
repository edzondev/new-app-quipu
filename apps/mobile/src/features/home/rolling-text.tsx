import { Text, View } from "react-native";
import Animated, { LayoutAnimationConfig, SlideInDown, SlideOutUp } from "react-native-reanimated";
import { easeOut } from "@/lib/motion";

const IN = SlideInDown.duration(240).easing(easeOut);
const OUT = SlideOutUp.duration(240).easing(easeOut);

/**
 * Digits that roll when they change: only the characters that differ slide (the new one up from below,
 * the old one out above). Each slot is sized by an invisible copy of its character, so nothing shifts.
 */
export function RollingText({ text, className }: { text: string; className: string }) {
	const chars = [...text];

	return (
		<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
			{/* The first render shows the digits as they are; only later changes roll. */}
			<LayoutAnimationConfig skipEntering>
				<View className="flex-row">
					{chars.map((char, index) => (
						// Counted from the right, so a longer number keeps its last digits in their slots.
						<View key={chars.length - index} className="overflow-hidden">
							<Text maxFontSizeMultiplier={1.2} className={`${className} opacity-0`}>
								{char}
							</Text>
							<Animated.View key={char} entering={IN} exiting={OUT} className="absolute inset-0">
								<Text maxFontSizeMultiplier={1.2} className={className}>
									{char}
								</Text>
							</Animated.View>
						</View>
					))}
				</View>
			</LayoutAnimationConfig>
		</View>
	);
}
