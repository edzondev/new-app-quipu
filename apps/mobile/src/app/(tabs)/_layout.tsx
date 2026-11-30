import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { formatLimaTime } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router, Tabs } from "expo-router";
import { type ComponentType, type ReactNode, useMemo } from "react";
import { type ColorValue, Text, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import Calendar from "reicon-react-native/icons/Calendar";
import ChartBar from "reicon-react-native/icons/ChartBar";
import Home from "reicon-react-native/icons/Home";
import List from "reicon-react-native/icons/List";
import Plus from "reicon-react-native/icons/Plus";
import ShieldCheck from "reicon-react-native/icons/ShieldCheck";
import WifiOff from "reicon-react-native/icons/WifiOff";
import { PressableScale } from "@/components/ui/pressable-scale";
import { HomeLoading } from "@/features/home/home-skeleton";
import { NameScreen } from "@/features/household/name-screen";
import { SpaceProvider, useSpace } from "@/features/household/space-context";
import { FAB_PLUS_SIZE, FLOATING_ACTIONS_OFFSET, TabBar } from "@/features/navigation/tab-bar";
import { DeletionPending } from "@/features/settings/deletion-pending";
import { useOfflineSince } from "@/lib/connection";
import { useThemeColor } from "@/lib/use-theme-color";

/** O2: without a connection, a neutral strip over every tab says how old the data on screen is. */
function OfflineFrame({ children }: { children: ReactNode }) {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const since = useOfflineSince();
	// This re-renders on every Convex connection change: a stable value keeps the screens below from re-rendering.
	const screenInsets = useMemo(
		() => (since !== null ? { ...insets, top: 0 } : insets),
		[since, insets],
	);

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
			<SafeAreaInsetsContext.Provider value={screenInsets}>
				{children}
			</SafeAreaInsetsContext.Provider>
		</View>
	);
}

function FloatingActions() {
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

function tabIcon(Icon: ComponentType<{ size?: number; color?: string }>) {
	return ({ color, size }: { color: ColorValue; size: number }) => (
		<Icon size={size} color={typeof color === "string" ? color : undefined} />
	);
}

export default function TabsLayout() {
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));

	if (profile === undefined) return <HomeLoading />;
	// Same rules as apps/web/src/routes/_app.tsx. A pending deletion goes first, and here and not in the
	// root stack, so /plan stays open from it.
	if (profile !== null && profile.deletionRunsAt !== null) {
		return <DeletionPending runsAt={profile.deletionRunsAt} />;
	}
	if (profile === null || (!profile.plan && !profile.hasHousehold)) {
		return <Redirect href="/onboarding" />;
	}
	// Who joined without Primeros pasos says their name before anything else: the partner would see «Alguien».
	if (profile.hasHousehold && profile.name.trim() === "") return <NameScreen />;

	return (
		// J8: without a personal plan, the app opens in Nuestro espacio.
		<SpaceProvider
			initialSpace={profile.hasHousehold && !profile.plan ? "household" : "personal"}
			hasHousehold={profile.hasHousehold}
		>
			<OfflineFrame>
				<Tabs
					tabBar={(props) => <TabBar {...props} />}
					screenOptions={{
						headerShown: false,
						animation: "none",
					}}
				>
					<Tabs.Screen name="index" options={{ title: "Inicio", tabBarIcon: tabIcon(Home) }} />
					<Tabs.Screen
						name="movements"
						options={{ title: "Movimientos", tabBarIcon: tabIcon(List) }}
					/>
					<Tabs.Screen
						name="progress"
						options={{ title: "Progreso", tabBarIcon: tabIcon(ChartBar) }}
					/>
					<Tabs.Screen
						name="savings"
						options={{ title: "Ahorros", tabBarIcon: tabIcon(ShieldCheck) }}
					/>
					<Tabs.Screen
						name="commitments"
						options={{ title: "Compromisos", tabBarIcon: tabIcon(Calendar) }}
					/>
				</Tabs>
			</OfflineFrame>
			<FloatingActions />
		</SpaceProvider>
	);
}
