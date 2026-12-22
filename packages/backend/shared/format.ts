const moneyFormat = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
	return moneyFormat.format(cents / 100);
}

const limaDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" });

export function getLimaDate(now = new Date()): string {
	return limaDateFormat.format(now);
}

type Cadence = "weekly" | "monthly" | "biweekly";
export const DAY_MS = 24 * 60 * 60 * 1000;

export function toUtc(date: string): number {
	return Date.parse(`${date}T00:00:00Z`);
}

export function fromUtc(ms: number): string {
	return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
	return fromUtc(toUtc(date) + days * DAY_MS);
}

export function daysBetween(from: string, to: string): number {
	return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

const EARLY_INCOME_DAYS: Record<Cadence, number> = { monthly: 3, biweekly: 2, weekly: 1 };

/** The last days of a cycle (3 monthly, 2 biweekly, 1 weekly), today included. */
export function isEarlyIncomeWindow(cadence: Cadence, today: string, endDate: string): boolean {
	return daysBetween(today, endDate) < EARLY_INCOME_DAYS[cadence];
}

type Split = { needs: number; wants: number; savings: number };

/** Floor wants and savings; Needs absorbs the leftover so the three always sum to incomeCents. */
export function splitIncome(incomeCents: number, split: Split) {
	const share = (percent: number) => Math.floor((incomeCents * percent) / 100);
	const wantsCents = share(split.wants);
	const savingsCents = share(split.savings);
	return { needsCents: incomeCents - wantsCents - savingsCents, wantsCents, savingsCents };
}

/**
 * Whole days a balance lasts, from today, at what was spent a day in this cycle. `day` is the day of
 * the cycle, from 1. Inicio's envelopes and the cycle's warnings both count with it.
 */
export function coveredDays(balanceCents: number, spentCents: number, day: number): number {
	if (spentCents <= 0) return Infinity;
	return Math.floor((Math.max(0, balanceCents) * day) / spentCents);
}
