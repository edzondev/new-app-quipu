import { moneyLabel } from "@quipu/backend/shared/activity";
import { formatDay } from "@quipu/backend/shared/dates";
import { Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { SheetHeader } from "@/components/ui/sheet-header";
import { freeCents, type Home } from "./today-spend";

function Line({
	label,
	value,
	strong = false,
	testID,
}: {
	label: string;
	value: string;
	strong?: boolean;
	testID?: string;
}) {
	return (
		<View
			testID={testID}
			className={`flex-row items-baseline justify-between gap-3 py-2 ${strong ? "border-t border-border" : ""}`}
		>
			<Text
				className={`min-w-0 flex-1 text-[15px] ${strong ? "font-semibold text-foreground" : "text-muted-foreground"}`}
			>
				{label}
			</Text>
			<Text className="shrink-0 font-mono text-[15px] text-foreground">{value}</Text>
		</View>
	);
}

/** C6: the day number is the free money divided by the days left, counting today. */
export function FormulaSheet({
	home,
	together,
	isPresented,
	onDismiss,
}: {
	home: Home;
	together: boolean;
	isPresented: boolean;
	onDismiss: () => void;
}) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<SheetHeader title="Cómo se calcula" />
			<Text className="mt-1 text-sm leading-5 text-muted-foreground">
				Lo libre, dividido entre los días que faltan para el cierre.
			</Text>
			<View className="mt-4">
				<Line
					label="Libre en Necesidades + Gustos"
					value={moneyLabel(freeCents(home))}
					testID="home-formula-free"
				/>
				<Line
					label={`÷ días hasta el cierre (${formatDay(home.endDate)})`}
					value={String(home.daysLeft)}
					testID="home-formula-days"
				/>
				<Line
					label={together ? "= pueden gastar hoy" : "= puedes gastar hoy"}
					value={moneyLabel(home.dailyCents)}
					strong
					testID="home-formula-daily"
				/>
			</View>
			<Text className="mt-3 text-[13px] leading-[19px] text-muted-foreground">
				Lo libre ya no incluye tus compromisos por pagar ni tu ahorro.
			</Text>
			<View className="mt-5">
				<Button label="Entendido" testID="home-formula-close" onPress={onDismiss} />
			</View>
		</BottomSheet>
	);
}
