import { useState } from "react";
import { Pressable, Text, View } from "react-native";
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
			<View className="mt-[22px] flex-row items-center gap-2">
				<SectionLabel testID="home-daily-label">{label}</SectionLabel>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Cómo se calcula"
					testID="home-formula-open"
					hitSlop={12}
					onPress={() => setOpen(true)}
					className="size-6 items-center justify-center rounded-full border-[1.5px] border-input active:opacity-60"
				>
					<Text className="text-xs font-bold text-muted-foreground">i</Text>
				</Pressable>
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
