import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { SheetHeader } from "@/components/ui/sheet-header";
import { AMOUNT_TITLES, ruleAmountOptions } from "./commitments";

/** F2d: the days 1–31 in a grid, the chosen one in clay. It keeps its own pick until «Listo». */
export function DayGrid({ value, onDone }: { value: string; onDone: (day: string) => void }) {
	const [selected, setSelected] = useState(value);

	return (
		<View>
			<SheetHeader title={AMOUNT_TITLES.day} />
			<View className="mt-2 flex-row flex-wrap">
				{ruleAmountOptions("day").map(({ value: day }) => {
					const isSelected = day === selected;
					return (
						<Pressable
							key={day}
							accessibilityRole="button"
							accessibilityLabel={`Día ${day}`}
							accessibilityState={{ selected: isSelected }}
							onPress={() => setSelected(day)}
							className="min-h-11 w-[14.28%] items-center justify-center active:opacity-60"
						>
							<View
								className={`size-10 items-center justify-center rounded-full ${isSelected ? "bg-primary" : ""}`}
							>
								<Text
									className={`text-[15px] ${isSelected ? "font-semibold text-primary-foreground" : "text-foreground"}`}
								>
									{day}
								</Text>
							</View>
						</Pressable>
					);
				})}
			</View>
			<Text className="mt-3 text-[13px] text-muted-foreground">
				Si el mes no tiene ese día, se usa el último.
			</Text>
			<View className="mt-4 mb-2">
				<Button label="Listo" disabled={!selected} onPress={() => onDone(selected)} />
			</View>
		</View>
	);
}
