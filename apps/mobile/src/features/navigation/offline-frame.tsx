import { formatLimaTime } from "@quipu/backend/shared/dates";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import WifiOff from "reicon-react-native/icons/WifiOff";
import { useOfflineSince } from "@/lib/connection";
import { useThemeColor } from "@/lib/use-theme-color";

/** O2: without a connection, a neutral strip over every tab says how old the data on screen is. */
export function OfflineFrame({ children }: { children: ReactNode }) {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const since = useOfflineSince();

	// Same tree either way, so the tabs keep their state when the strip comes and goes.
	return (
		<View className="flex-1 bg-background">
			{since !== null ? (
				<View className="px-6" style={{ paddingTop: insets.top + 12 }}>
					<View
						accessibilityLiveRegion="polite"
						className="flex-row items-center gap-2.5 rounded-[18px] bg-muted px-3.5 py-2.5"
					>
						<WifiOff size={16} color={foreground} />
						<Text className="min-w-0 flex-1 text-[12.5px] font-semibold text-foreground">
							{`Sin conexión · datos de las ${formatLimaTime(since)}`}
						</Text>
					</View>
				</View>
			) : null}
			{/* The strip already sits below the status bar: the screens under it start without the top inset. */}
			<SafeAreaInsetsContext.Provider value={since !== null ? { ...insets, top: 0 } : insets}>
				{children}
			</SafeAreaInsetsContext.Provider>
		</View>
	);
}
