import { Tabs } from "expo-router";
import { Image, type ImageSourcePropType, Text } from "react-native";
import { useResolveClassNames } from "uniwind";

const TABS: { name: string; title: string; icon: ImageSourcePropType }[] = [
	{ name: "index", title: "Inicio", icon: require("@/assets/mira/home.png") },
	{ name: "movements", title: "Movimientos", icon: require("@/assets/mira/movements.png") },
	{ name: "savings", title: "Ahorros", icon: require("@/assets/mira/savings.png") },
	{ name: "settings", title: "Ajustes", icon: require("@/assets/mira/settings.png") },
];

export default function TabLayout() {
	const tabBarStyle = useResolveClassNames("border-t border-border bg-background");
	return (
		<Tabs screenOptions={{ headerShown: false, tabBarStyle }}>
			{TABS.map((tab) => (
				<Tabs.Screen
					key={tab.name}
					name={tab.name}
					options={{
						title: tab.title,
						tabBarIcon: ({ focused }) => (
							<Image
								source={tab.icon}
								className="size-6"
								tintColorClassName={focused ? "accent-primary" : "accent-muted-foreground"}
							/>
						),
						tabBarLabel: ({ focused, children }) => (
							<Text
								className={
									focused
										? "font-sans text-[11px] text-foreground"
										: "font-sans text-[11px] text-muted-foreground"
								}
							>
								{children}
							</Text>
						),
					}}
				/>
			))}
		</Tabs>
	);
}
