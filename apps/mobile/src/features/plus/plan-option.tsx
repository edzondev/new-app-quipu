import { type Interval, monthlyEquivalent } from "@quipu/backend/shared/billing";
import { formatCents } from "@quipu/backend/shared/budget";
import * as Haptics from "expo-haptics";
import { Text, View } from "react-native";
import { PressableScale } from "@/components/ui/pressable-scale";
import type { storePrice } from "./plus";

const LABEL: Record<Interval, string> = { year: "Anual", month: "Mensual" };
const PER: Record<Interval, string> = { year: "al año", month: "al mes" };

export function PlanOption({
	interval,
	price,
	savedCents,
	selected,
	onPress,
}: {
	interval: Interval;
	price: ReturnType<typeof storePrice>;
	savedCents: number | null;
	selected: boolean;
	onPress: () => void;
}) {
	return (
		<PressableScale
			scale={0.985}
			accessibilityRole="radio"
			accessibilityState={{ selected }}
			onPress={() => {
				if (selected) return;
				void Haptics.selectionAsync();
				onPress();
			}}
			className={`min-h-16 flex-row items-center justify-between gap-3 rounded-2xl px-4 py-3 ${selected ? "border-2 border-foreground" : "border border-input"}`}
		>
			<View className="min-w-0 flex-1">
				<View className="flex-row flex-wrap items-center gap-2">
					<Text className="text-[15px] font-semibold text-foreground">{LABEL[interval]}</Text>
					{savedCents === null ? null : (
						<Text className="text-xs font-semibold text-envelope-savings">
							Ahorras S/ {formatCents(savedCents)}
						</Text>
					)}
				</View>
				{interval === "year" && price?.cents != null ? (
					<Text className="text-xs text-muted-foreground">
						Equivale a S/ {formatCents(monthlyEquivalent(price.cents))} al mes.
					</Text>
				) : null}
			</View>
			<Text className="shrink-0 font-mono text-[15px] text-foreground">
				{price === null ? "Precio por confirmar" : `${price.label} ${PER[interval]}`}
			</Text>
		</PressableScale>
	);
}
