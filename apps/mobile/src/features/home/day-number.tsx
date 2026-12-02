import { Text, View } from "react-native";
import { RollingText } from "./rolling-text";
import { heroSize } from "./today-spend";

// Complete classes, one per size `heroSize` returns: letter spacing is −0.055 em of each one.
const WHOLE_TEXT = {
	88: "text-[88px] leading-[88px] tracking-[-4.84px]",
	68: "text-[68px] leading-[68px] tracking-[-3.74px]",
	56: "text-[56px] leading-[56px] tracking-[-3.08px]",
	48: "text-[48px] leading-[48px] tracking-[-2.64px]",
} as const;

/** The day number: «S/» small and high, the soles big, the cents smaller and quieter. */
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
			className="flex-row items-start"
		>
			<Text
				maxFontSizeMultiplier={1.2}
				className="mt-3 mr-1.5 font-mono text-[22px] leading-[22px] text-muted-foreground"
			>
				S/
			</Text>
			<RollingText
				text={whole}
				className={`font-mono ${WHOLE_TEXT[heroSize(whole)]} ${over ? "text-warning-foreground" : "text-foreground"}`}
			/>
			<View className="mt-2.5 ml-1">
				<RollingText
					text={`.${decimals}`}
					className="font-mono text-[34px] leading-[34px] tracking-[-0.68px] text-cents"
				/>
			</View>
		</View>
	);
}
