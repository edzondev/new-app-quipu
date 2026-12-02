import { useState } from "react";
import { Pressable, Text } from "react-native";
import { FormulaSheet } from "./formula-sheet";
import type { Home } from "./today-spend";

/** The «i» next to the day number and the sheet it opens. Its state lives here, so opening it renders nothing else. */
export function FormulaButton({ home, together }: { home: Home; together: boolean }) {
	const [open, setOpen] = useState(false);

	return (
		<>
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
			<FormulaSheet
				home={home}
				together={together}
				isPresented={open}
				onDismiss={() => setOpen(false)}
			/>
		</>
	);
}
