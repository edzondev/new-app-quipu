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

/** The day number is 88 dp; it steps down as the whole part grows so «S/ 1,333.33» still fits 360 dp. */
export function heroSize(whole: string) {
	if (whole.length <= 3) return 88;
	if (whole.length <= 5) return 68;
	if (whole.length === 6) return 56;
	return 48;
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

/**
 * The line under the day number. `daily`: nothing spent yet today (see `todaySpendSummary`).
 * `payLate`: C2c, which names the cycle instead of promising it is safe.
 */
export function spendSubtitle(
	{ daysLeft, startDate, endDate }: Pick<Home, "daysLeft" | "startDate" | "endDate">,
	together: boolean,
	daily: boolean,
	payLate = false,
) {
	const text = formatDaysLeft(daysLeft);
	const left = `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
	if (payLate) return `Ciclo ${formatRange(startDate, endDate)}. ${left}.`;
	if (together) return `${left} · ciclo ${formatRange(startDate, endDate)}.`;
	return daily ? `Sin comprometer tu ciclo. ${left}.` : left;
}

/**
 * C2c: the cycle opened with what was left over and the pay is not registered. The opening day asks
 * «¿Ya te pagaron?» (C2b) and an empty cycle already asks for the pay (C2), so this is the days after.
 */
export function isPayLate(
	{ hasIncome, empty, startDate }: Pick<Home, "hasIncome" | "empty" | "startDate">,
	today: string,
	together: boolean,
) {
	return !together && !hasIncome && !empty && today > startDate;
}

/**
 * C3: the cycle has money but the day number is 0. Names only what ran out; null when it is not a crisis.
 * Without income it is C2 or C2c, and an overspent day is «Hoy te pasaste».
 */
export function crisisNote({
	hasIncome,
	dailyCents,
	overCents,
	needsCents,
	wantsCents,
}: Pick<Home, "hasIncome" | "dailyCents" | "overCents" | "needsCents" | "wantsCents">) {
	if (!hasIncome || dailyCents > 0 || overCents > 0) return null;
	const needsOut = needsCents <= 0;
	const wantsOut = wantsCents <= 0;
	if (needsOut && wantsOut) return "Necesidades y Gustos se agotaron.";
	if (wantsOut) return "Gustos se agotó.";
	if (needsOut) return "Necesidades se agotó.";
	return "Lo que queda del ciclo ya está comprometido.";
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
