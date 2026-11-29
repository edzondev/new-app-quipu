import { Pressable, Text } from "react-native";

/** Underlined link under a row or a notice, with its 44 px touch area. */
export function RowLink({
	label,
	onPress,
	warning = false,
	disabled = false,
	testID,
}: {
	label: string;
	onPress: () => void;
	warning?: boolean;
	disabled?: boolean;
	testID?: string;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityState={{ disabled }}
			testID={testID}
			disabled={disabled}
			onPress={onPress}
			className="min-h-11 justify-center self-start active:opacity-60"
		>
			<Text
				className={`text-[13px] font-semibold underline ${warning ? "text-warning-foreground" : "text-foreground"}`}
			>
				{label}
			</Text>
		</Pressable>
	);
}
