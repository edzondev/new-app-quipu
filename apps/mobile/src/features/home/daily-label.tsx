import { useState } from "react";
import { Text, View } from "react-native";
import { PressableScale } from "@/components/ui/pressable-scale";
import { SectionLabel } from "@/components/ui/section-label";
import { FormulaSheet } from "./formula-sheet";
import type { Home } from "./today-spend";

/** The day number's label with the «i» next to it, and the sheet the «i» opens. Its state lives here, so opening it renders nothing else. */
export function DailyLabel({
	label,
	home,
	together,
}: {
	label: string;
	home: Home;
	together: boolean;
}) {
	const [open, setOpen] = useState(false);

	return (
		<>
			<View className="mt-7 flex-row items-center gap-1.5">
				<SectionLabel testID="home-daily-label">{label}</SectionLabel>
				<PressableScale
					accessibilityRole="button"
					accessibilityLabel="Cómo se calcula"
					testID="home-formula-open"
					hitSlop={10}
					onPress={() => setOpen(true)}
					className="size-7 items-center justify-center rounded-full"
				>
					<View className="size-5 items-center justify-center rounded-full border-[1.5px] border-input">
						<Text className="text-[11px] font-bold text-muted-foreground">i</Text>
					</View>
				</PressableScale>
			</View>
			{/* A sibling of the row, not inside it: the sheet's host view must not take a slot in the row. */}
			<FormulaSheet
				home={home}
				together={together}
				isPresented={open}
				onDismiss={() => setOpen(false)}
			/>
		</>
	);
}
