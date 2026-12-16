import { View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { card, clay, Icon, paper } from "@/features/ui";
const tabs = [
	["index", "Inicio", "home"],
	["movimientos", "Movimientos", "movements"],
	["ahorros", "Ahorros", "savings"],
	["ajustes", "Ajustes", "settings"],
] as const;
export default function TabLayout() {
	const { bottom } = useSafeAreaInsets();
	return (
		<Tabs
			safeAreaInsets={{ bottom: 0 }}
			screenOptions={{
				headerShown: false,
				sceneStyle: { backgroundColor: paper },
				tabBarActiveTintColor: clay,
				tabBarInactiveTintColor: "#7B7169",
				tabBarStyle: {
					position: "absolute",
					bottom: bottom + 8,
					marginHorizontal: 12,
					height: 64,
					padding: 4,
					borderRadius: 32,
					backgroundColor: card,
					borderTopWidth: 0,
					boxShadow: "0 6px 16px #281C1226",
				},
				tabBarIconStyle: { width: 52, height: 30, borderRadius: 15 },
				tabBarLabelPosition: "below-icon",
			}}
		>
			{tabs.map(([name, title, icon]) => (
				<Tabs.Screen
					key={name}
					name={name}
					options={{
						title,
						tabBarIcon: ({ focused }) => (
							<TabIcon focused={focused} color={focused ? clay : "#7B7169"} name={icon} />
						),
						tabBarLabelStyle: { fontSize: 10.5, fontFamily: "Manrope600" },
					}}
				/>
			))}
		</Tabs>
	);
}

function TabIcon({
	focused,
	color,
	name,
}: {
	focused: boolean;
	color: string;
	name: (typeof tabs)[number][2];
}) {
	return (
		<View
			className="items-center justify-center"
			style={{
				width: 52,
				height: 30,
				borderRadius: 15,
				backgroundColor: focused ? "#B54D261A" : "transparent",
			}}
		>
			<Icon name={name} color={color} size={22} />
		</View>
	);
}
