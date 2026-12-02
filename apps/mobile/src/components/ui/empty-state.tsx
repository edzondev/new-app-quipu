import type { ReactNode } from "react";
import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Button } from "@/components/ui/button";
import { useThemeColor } from "@/lib/use-theme-color";

/** The logo's two leaves, outline only. */
function Leaves() {
	const left = useThemeColor("--color-foreground");
	const right = useThemeColor("--color-primary");
	return (
		<Svg width={80} height={80} viewBox="80 120 860 860" accessibilityElementsHidden>
			<Path
				fill="none"
				stroke={left}
				strokeWidth={28}
				strokeLinejoin="round"
				strokeLinecap="round"
				d="M230 442c70-17 151 2 213 42 77 49 117 148 111 257-1.321 24-5 39-24 44-33 8.25-69 10.75-104 2-134-33.5-208-123-217-267-1.6-25.6-4-50 2-63 4-8 10-13 19-15"
			/>
			<Path
				fill="none"
				stroke={right}
				strokeWidth={28}
				strokeLinejoin="round"
				strokeLinecap="round"
				d="M774 237c13-1.5 26 7 29 28 8 56 18 102 18 143 0 145-64 258-189 328-16 8.96-27 3-27-12 0-99-27-180-85-241-6-6.31-7-11-4-23 30.75-123 126-207.77 258-223"
			/>
		</Svg>
	);
}

/**
 * The one empty state of every screen: leaves, title, an optional line and an optional button.
 * It fills the space under the header, with the group on the left and centered vertically.
 */
export function EmptyState({
	title,
	line,
	action,
	testID,
	children,
}: {
	children?: ReactNode;
	title: string;
	line?: string;
	action?: {
		label: string;
		onPress: () => void;
		/** «Limpiar filtros» is ink; everything else is clay. */
		variant?: "primary" | "ink";
		loading?: boolean;
		testID?: string;
	};
	testID?: string;
}) {
	return (
		<View testID={testID} className="flex-1 justify-center pb-16">
			<Leaves />
			<Text className="mt-8 text-[26px] leading-tight font-semibold text-foreground">{title}</Text>
			{line ? <Text className="mt-2.5 text-sm text-muted-foreground">{line}</Text> : null}
			{action ? (
				<View className="mt-6 self-start">
					<Button {...action} />
				</View>
			) : null}
			{children}
		</View>
	);
}
