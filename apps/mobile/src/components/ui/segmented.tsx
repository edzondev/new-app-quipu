import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { SPRING } from "@/lib/motion";

const SIZES = {
	md: { item: "h-10 flex-1 px-2", label: "text-sm" },
	sm: { item: "h-10 shrink px-[13px]", label: "text-[12.5px]" },
} as const;

type Slot = { x: number; width: number };

/** Two or three options in a 48 dp capsule. The pill slides to the chosen one (220 ms, no bounce). */
export function Segmented({
	options,
	selectedIndex,
	onChange,
	size = "md",
	optionTestIDs,
}: {
	options: readonly string[];
	selectedIndex: number;
	onChange: (index: number) => void;
	size?: keyof typeof SIZES;
	/** One per option, in the order of `options`. */
	optionTestIDs?: readonly (string | undefined)[];
}) {
	const classes = SIZES[size];
	const slots = useRef<Slot[]>([]);
	const placed = useRef(false);
	const x = useSharedValue(0);
	const width = useSharedValue(0);
	const pill = useAnimatedStyle(() => ({
		width: width.get(),
		opacity: width.get() > 0 ? 1 : 0,
		transform: [{ translateX: x.get() }],
	}));

	const moveTo = useCallback(
		(index: number) => {
			const slot = slots.current[index];
			if (!slot) return;
			// The first time it sits in place; after that it slides.
			x.set(placed.current ? withSpring(slot.x, SPRING.snappy) : slot.x);
			width.set(placed.current ? withSpring(slot.width, SPRING.snappy) : slot.width);
			placed.current = true;
		},
		[x, width],
	);

	// The pill follows the selection, which can also change from outside (leaving Nuestro espacio).
	useEffect(() => moveTo(selectedIndex), [selectedIndex, moveTo]);

	return (
		<View className="h-12 flex-row items-center gap-0.5 rounded-full bg-secondary p-1">
			<Animated.View
				pointerEvents="none"
				style={pill}
				className="absolute top-1 bottom-1 left-0 rounded-full bg-popover shadow-sm dark:shadow-none"
			/>
			{options.map((label, index) => {
				const selected = index === selectedIndex;
				return (
					<Pressable
						// By position: an option can be a name the person typed, equal to another one.
						key={index}
						accessibilityRole="button"
						accessibilityState={{ selected }}
						accessibilityLabel={label}
						testID={optionTestIDs?.[index]}
						hitSlop={4}
						onLayout={({ nativeEvent: { layout } }) => {
							slots.current[index] = { x: layout.x, width: layout.width };
							if (index === selectedIndex) moveTo(index);
						}}
						onPress={() => {
							if (selected) return;
							void Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick);
							onChange(index);
						}}
						className={`items-center justify-center rounded-full ${classes.item}`}
					>
						<Text
							className={`font-semibold ${classes.label} ${selected ? "text-foreground" : "text-muted-foreground"}`}
							numberOfLines={1}
						>
							{label}
						</Text>
					</Pressable>
				);
			})}
		</View>
	);
}
