import { moneyLabel } from "@quipu/backend/shared/activity";
import { formatDay } from "@quipu/backend/shared/dates";
import { Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { SheetHeader } from "@/components/ui/sheet-header";
import { freeCents, type Home } from "./today-spend";

function Line({ label, value, testID }: { label: string; value: string; testID?: string }) {
	return (
		<Text testID={testID} className="text-[13px] leading-[23px] text-muted-foreground">
			{label} <Text className="font-mono text-foreground">{value}</Text>
		</Text>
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
			<SheetHeader title="Cómo se calcula" onClose={onDismiss} />
			<Text className="mt-2 text-[15px] leading-[22px] text-foreground">
				Lo libre, dividido entre los días que faltan para el cierre.
			</Text>
			<View className="mt-4 gap-0.5">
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
					testID="home-formula-daily"
				/>
			</View>
			<Text className="mt-3 text-xs leading-[18px] text-muted-foreground">
				Lo libre ya no incluye tus compromisos por pagar ni tu ahorro.
			</Text>
			<View className="mt-[22px]">
				<Button
					variant="secondary"
					label="Entendido"
					testID="home-formula-close"
					onPress={onDismiss}
				/>
			</View>
		</BottomSheet>
	);
}
