import type { Cadence, CycleStartDay, Plan } from "@quipu/backend/shared/plan";
import { FREQUENCY_LABELS, getStartDayLabel } from "@quipu/backend/shared/start-day";

export type Cycle = Pick<Plan, "cadence" | "cycleStartDay">;

export const CADENCE_ORDER = [
	"monthly",
	"biweekly",
	"weekly",
] as const satisfies readonly Cadence[];

export function cycleRowValue({ cadence, cycleStartDay }: Cycle) {
	return `${FREQUENCY_LABELS[cadence]} · ${getStartDayLabel(cadence, cycleStartDay).toLowerCase()}`;
}

export function currentCycleText({ cadence, cycleStartDay }: Cycle) {
	const every = FREQUENCY_LABELS[cadence].toLowerCase();
	if (cadence === "monthly" && cycleStartDay !== "last") {
		return `${every}, del ${cycleStartDay} al ${cycleStartDay === 1 ? 31 : cycleStartDay - 1}`;
	}
	return `${every}, desde ${startPhrase(cadence, cycleStartDay)}`;
}

function startPhrase(cadence: Cadence, day: CycleStartDay) {
	if (cadence === "weekly") return `el ${getStartDayLabel(cadence, day).toLowerCase()}`;
	return day === "last" ? "el último día del mes" : `el día ${day}`;
}
