import { type CycleStartDay, parseStartDay } from "@quipu/backend/shared/plan";
import {
	DEFAULT_START_DAY,
	describeCycleChange,
	FREQUENCY_LABELS,
	getStartDayLabel,
} from "@quipu/backend/shared/start-day";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { CADENCE_ORDER, type Cycle, currentCycleText } from "@/features/cycle/cycle-days";
import { DayList } from "@/features/cycle/day-list";
import { DayRow } from "@/features/cycle/day-row";

function isSameCycle(a: Cycle, b: Cycle) {
	return a.cadence === b.cadence && a.cycleStartDay === b.cycleStartDay;
}

// The sheet unmounts its content when it closes: each opening starts from the saved cycle.
export function CycleForm({
	cycle,
	nextCycle,
	currentEndDate,
	onSave,
	onClose,
}: {
	/** The cycle that applies now. */
	cycle: Cycle;
	/** A change saved for the next cycle, if there is one: the form starts from it. */
	nextCycle: Cycle | null;
	currentEndDate: string;
	onSave: (cycle: Cycle) => void;
	onClose: () => void;
}) {
	const start = nextCycle ?? cycle;
	const [cadence, setCadence] = useState(start.cadence);
	const [day, setDay] = useState<CycleStartDay>(start.cycleStartDay);
	const [picking, setPicking] = useState(false);

	if (picking) {
		return (
			<DayList
				cadence={cadence}
				value={day}
				onPick={(picked) => {
					setDay(picked);
					setPicking(false);
				}}
			/>
		);
	}

	const next = { cadence, cycleStartDay: day };
	const unchanged = isSameCycle(next, start);

	return (
		<View>
			<SheetHeader title="Tu ciclo" />
			<Text className="mt-1.5 text-sm leading-[21px] text-muted-foreground">
				Ahora: {currentCycleText(cycle)}.
			</Text>
			<View className="mt-4">
				<Chips
					options={CADENCE_ORDER.map((option) => FREQUENCY_LABELS[option])}
					selectedIndex={CADENCE_ORDER.indexOf(cadence)}
					onChange={(index) => {
						const picked = CADENCE_ORDER[index];
						setCadence(picked);
						setDay(parseStartDay(DEFAULT_START_DAY[picked]));
					}}
				/>
			</View>
			<View className="mt-3">
				<DayRow
					label="Te pagan"
					value={getStartDayLabel(cadence, day)}
					accessibilityLabel={`Te pagan ${getStartDayLabel(cadence, day)}. Cambiar`}
					onPress={() => setPicking(true)}
				/>
			</View>
			{/* Going back to the cycle that applies now clears the pending change: nothing to explain. */}
			{isSameCycle(next, cycle) ? null : (
				<View className="mt-3.5">
					<Notice>{describeCycleChange(next, currentEndDate)}</Notice>
				</View>
			)}
			<View className="mt-[18px] mb-2">
				<Button
					label="Guardar"
					disabled={unchanged}
					onPress={() => {
						onSave(next);
						onClose();
					}}
				/>
			</View>
		</View>
	);
}
