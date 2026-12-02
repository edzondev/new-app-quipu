import type { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/budget";
import { daysBetween, formatDaysLeft, formatRange } from "@quipu/backend/shared/dates";
import type { FunctionReturnType } from "convex/server";

/** What Inicio and Ajustes read of a space's open cycle. */
export type Home = FunctionReturnType<typeof api.balances.getHome>;

type TodaySpendInput = Pick<Home, "overCents" | "spentTodayCents" | "leftCents" | "dailyCents">;

export function amountParts(cents: number) {
	const [whole, decimals] = formatCents(cents).split(".");
	return { whole, decimals };
}

/** The free money the day number divides: what «Cómo se calcula» shows. Same sum as the web. */
export function freeCents({
	needsCents,
	wantsCents,
	pendingCents,
	spentTodayCents,
}: Pick<Home, "needsCents" | "wantsCents" | "pendingCents" | "spentTodayCents">) {
	return Math.max(0, needsCents + wantsCents - pendingCents + spentTodayCents);
}

const LABELS = {
	personal: { over: "Hoy te pasaste", spent: "Te queda hoy", daily: "Puedes gastar hoy" },
	// C4 says «juntos» for the daily number; the other two come from the web.
	together: { over: "Hoy se pasaron", spent: "Les queda hoy", daily: "Pueden gastar hoy juntos" },
} as const;

/** Same rule as the web home page: over → left today → daily. `together`: Nuestro espacio. */
export function todaySpendSummary(
	{ overCents, spentTodayCents, leftCents, dailyCents }: TodaySpendInput,
	together = false,
) {
	const over = overCents > 0;
	const spent = spentTodayCents > 0;
	const cents = over ? overCents : spent ? leftCents : dailyCents;
	const { whole, decimals } = amountParts(cents);
	const labels = LABELS[together ? "together" : "personal"];
	const label = over ? labels.over : spent ? labels.spent : labels.daily;
	return { whole, decimals, label, over, daily: !over && !spent };
}

/** The line under the day number. `daily`: nothing spent yet today (see `todaySpendSummary`). */
export function spendSubtitle(
	{ daysLeft, startDate, endDate }: Pick<Home, "daysLeft" | "startDate" | "endDate">,
	together: boolean,
	daily: boolean,
) {
	const text = formatDaysLeft(daysLeft);
	const left = `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
	if (together) return `${left} · ciclo ${formatRange(startDate, endDate)}.`;
	return daily ? `Sin comprometer tu ciclo. ${left}.` : left;
}

/** How full an envelope's bar is: what's left of what was assigned, from 0 to 100. */
export function envelopeFillPercent(leftCents: number, assignedCents: number) {
	if (assignedCents <= 0) return 0;
	return Math.min(100, Math.max(0, (leftCents / assignedCents) * 100));
}

/** When a commitment falls due, counted from today. */
export function dueLabel(dueDate: string, today: string) {
	const days = daysBetween(today, dueDate);
	if (days < 0) return days === -1 ? "Venció ayer" : `Venció hace ${-days} días`;
	if (days === 0) return "Vence hoy";
	if (days === 1) return "Vence mañana";
	return `Vence en ${days} días`;
}
