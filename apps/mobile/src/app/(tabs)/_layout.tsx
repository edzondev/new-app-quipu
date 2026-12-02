import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { Redirect, Tabs } from "expo-router";
import type { ComponentType } from "react";
import type { ColorValue } from "react-native";
import Calendar from "reicon-react-native/icons/Calendar";
import ChartBar from "reicon-react-native/icons/ChartBar";
import Home from "reicon-react-native/icons/Home";
import List from "reicon-react-native/icons/List";
import ShieldCheck from "reicon-react-native/icons/ShieldCheck";
import { HomeLoading } from "@/features/home/home-loading";
import { NameScreen } from "@/features/household/name-screen";
import { SpaceProvider } from "@/features/household/space-context";
import { FloatingActions } from "@/features/navigation/floating-actions";
import { OfflineFrame } from "@/features/navigation/offline-frame";
import { TabBar } from "@/features/navigation/tab-bar";
import { DeletionPending } from "@/features/settings/deletion-pending";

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
			hasPlan={Boolean(profile.plan)}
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
