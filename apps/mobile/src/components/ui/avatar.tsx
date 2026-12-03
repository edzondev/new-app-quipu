import { Text, View } from "react-native";

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
	return (
		<View
			className={`items-center justify-center rounded-full border border-foreground/6 bg-secondary ${large ? "size-[52px]" : "size-12"}`}
		>
			<Text className={`font-medium text-foreground ${large ? "text-[21px]" : "text-[19px]"}`}>
				{name.charAt(0).toUpperCase()}
			</Text>
		</View>
	);
}
