import { Text, View } from "react-native";

export function DayNumber({
	whole,
	decimals,
	over,
	testID,
}: {
	whole: string;
	decimals: string;
	over: boolean;
	testID: string;
}) {
	return (
		<View
			accessible
			accessibilityLabel={`S/ ${whole}.${decimals}`}
			testID={testID}
			className="flex-row items-start gap-1"
		>
			<Text className="mt-2.5 font-mono text-2xl text-muted-foreground">S/</Text>
			<Text
				className={`font-mono text-[80px] leading-none tracking-tight ${over ? "text-warning-foreground" : "text-foreground"}`}
			>
				{whole}
			</Text>
			<Text className="mt-2 font-mono text-[36px] leading-none tracking-tight text-muted-foreground">
				.{decimals}
			</Text>
		</View>
	);
}
