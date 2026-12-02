import * as Haptics from "expo-haptics";
import { Pressable, Text, View } from "react-native";

export function RadioRow({
	label,
	selected,
	onSelect,
}: {
	label: string;
	selected: boolean;
	onSelect: () => void;
}) {
	return (
		<Pressable
			accessibilityRole="radio"
			accessibilityState={{ selected }}
			onPress={() => {
				if (selected) return;
				void Haptics.selectionAsync();
				onSelect();
			}}
			className="min-h-11 flex-row items-center gap-3 py-2 active:opacity-60"
		>
			<View
				className={`size-[22px] items-center justify-center rounded-full border-[1.5px] ${selected ? "border-foreground" : "border-input"}`}
			>
				{selected ? <View className="size-3 rounded-full bg-foreground" /> : null}
			</View>
			<Text className="min-w-0 flex-1 text-[15px] leading-5 text-foreground">{label}</Text>
		</Pressable>
	);
}
