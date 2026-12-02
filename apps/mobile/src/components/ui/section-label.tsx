import { Text } from "react-native";

export function SectionLabel({ children, testID }: { children: string; testID?: string }) {
	return (
		<Text
			testID={testID}
			className="text-[11px] font-bold tracking-[1.54px] text-muted-foreground uppercase"
		>
			{children}
		</Text>
	);
}
