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
	if (spentCents <= 0) return "Alcanza todo el ciclo";
	const days = Math.floor((balanceCents * day) / spentCents);
	if (days >= daysLeft) return "Alcanza todo el ciclo";
	return days === 1 ? "Alcanza 1 día" : `Alcanza ${days} días`;
}
