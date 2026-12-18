/** How far a goal is, from 0 to 100. Past its target it stays at 100. */
export function progressPercent(savedCents: number, targetCents: number): number {
	return Math.min(100, Math.floor((savedCents * 100) / targetCents));
}
