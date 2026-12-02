import { Text, View } from "react-native";

export function Streak({ streak, exact }: { streak: number; exact: boolean }) {
	if (streak === 0) {
		return (
			<Text className="mt-3.5 text-[13px] text-muted-foreground">
				Todavía no tienes ciclos seguidos sin quedarte sin margen
			</Text>
		);
	}

	return (
		<View className="mt-3.5 flex-row items-baseline gap-2.5">
			{exact ? null : <Text className="text-xs text-muted-foreground">Al menos</Text>}
			<Text className="font-mono text-[56px] leading-none text-foreground">{streak}</Text>
			<View className="shrink">
				<Text className="text-[15px] font-semibold text-foreground">
					{streak === 1 ? "ciclo seguido" : "ciclos seguidos"}
				</Text>
				<Text className="text-[15px] font-semibold text-foreground">sin quedarte sin margen</Text>
			</View>
		</View>
	);
}
