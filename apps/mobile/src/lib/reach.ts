import { coveredDays } from "@quipu/backend/shared/format";

/**
 * How long an envelope lasts at this cycle's pace: what it has spent a day, on average. `day` is the
 * day of the cycle, from 1; `daysLeft` counts today.
 */
export function reach(
	balanceCents: number,
	spentCents: number,
	{ day, daysLeft }: { day: number; daysLeft: number },
): string {
	if (balanceCents <= 0) return "Sin saldo";
	const days = coveredDays(balanceCents, spentCents, day);
	if (days >= daysLeft) return "Alcanza todo el ciclo";
	return days === 1 ? "Alcanza 1 día" : `Alcanza ${days} días`;
}
