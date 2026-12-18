import { Tabs } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Icon, type IconName } from "@/lib/icons";

const TABS: { name: string; title: string; icon: IconName }[] = [
	{ name: "index", title: "Inicio", icon: "home" },
	{ name: "movements", title: "Movimientos", icon: "list" },
	{ name: "savings", title: "Ahorros", icon: "jar" },
	{ name: "settings", title: "Ajustes", icon: "gear" },
];

/** q-tabs: four tabs on the paper, the active icon in clay. */
export default function TabLayout() {
	return (
		<Tabs
			screenOptions={{ headerShown: false }}
			tabBar={({ state, navigateToTab }) => (
				<View className="flex-row bg-background px-2 pt-1.5 pb-safe-or-7">
					{state.routes.map((route, index) => {
						const tab = TABS.find((t) => t.name === route.name);
						if (!tab) return null;
						const focused = state.index === index;
						return (
							<Pressable
								key={route.key}
								className="h-[52px] flex-1 basis-0 items-center justify-center gap-1"
								accessibilityRole="tab"
								accessibilityState={{ selected: focused }}
								accessibilityLabel={tab.title}
								onPress={() => {
									if (!focused) navigateToTab(route.key);
								}}
							>
								<Icon
									name={tab.icon}
									size={22}
									colorClassName={focused ? "accent-primary" : "accent-muted-foreground"}
								/>
								<Text
									className={
										focused
											? "font-sans-semibold text-[11px] text-foreground"
											: "font-sans-semibold text-[11px] text-muted-foreground"
									}
								>
									{tab.title}
								</Text>
							</Pressable>
						);
					})}
				</View>
			)}
		>
			{TABS.map((tab) => (
				<Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
			))}
		</Tabs>
	);
}
