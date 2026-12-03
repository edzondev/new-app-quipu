import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fadeQuick, fadeQuickOut } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";

const TAB_BAR_HEIGHT = 64;
const TAB_BAR_BOTTOM_GAP = 8;
const FAB_GAP_ABOVE_BAR = 20;
export const FAB_PLUS_SIZE = 48;

/** Clears the floating pill and the FABs above it. Add `insets.bottom` separately. */
export const TAB_BAR_SPACE =
	TAB_BAR_BOTTOM_GAP + TAB_BAR_HEIGHT + FAB_GAP_ABOVE_BAR + FAB_PLUS_SIZE;

/** Bottom offset for FloatingActions (above the pill, below the safe area). */
export const FLOATING_ACTIONS_OFFSET = TAB_BAR_BOTTOM_GAP + TAB_BAR_HEIGHT + FAB_GAP_ABOVE_BAR;

/** Solid pill (no blur), five tabs; the chosen one in clay over a soft clay capsule. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
	const insets = useSafeAreaInsets();
	const primary = useThemeColor("--color-primary");
	const muted = useThemeColor("--color-muted-foreground");
	const shadow = useThemeColor("--color-shadow");

	return (
		<View
			pointerEvents="box-none"
			className="absolute right-0 left-0"
			style={{ bottom: insets.bottom + TAB_BAR_BOTTOM_GAP }}
		>
			<View
				className="mx-3 h-16 flex-row items-center justify-between rounded-full border border-border bg-popover px-1"
				style={{
					shadowColor: shadow,
					shadowOffset: { width: 0, height: 12 },
					shadowOpacity: 0.3,
					shadowRadius: 14,
					elevation: 10,
				}}
			>
				{state.routes.map((route, index) => {
					const options = descriptors[route.key]?.options;
					if (!options) return null;

					const selected = state.index === index;
					const label = typeof options.title === "string" ? options.title : route.name;
					const color = selected ? primary : muted;
					const icon = options.tabBarIcon?.({ focused: selected, color, size: 22 });

					return (
						<Pressable
							key={route.key}
							accessibilityRole="tab"
							accessibilityState={{ selected }}
							accessibilityLabel={label}
							onPress={() => {
								if (!selected) navigateToTab(route.key);
							}}
							className="h-14 w-[74px] items-center justify-center gap-[3px] rounded-full"
						>
							{selected ? (
								<Animated.View
									entering={fadeQuick}
									exiting={fadeQuickOut}
									className="absolute top-[5px] h-[30px] w-[52px] rounded-full bg-primary/10"
								/>
							) : null}
							{icon}
							<Text
								className={`text-[10.5px] ${selected ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}
								numberOfLines={1}
							>
								{label}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}
