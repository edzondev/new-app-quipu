type Cadence = "weekly" | "monthly" | "biweekly";
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = "ene feb mar abr may jun jul ago set oct nov dic".split(" ");
const MONTH_NAMES =
	"enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(
		" ",
	);
const WEEKDAYS = "dom lun mar mié jue vie sáb".split(" ");
function toUtc(date: string): number {
	return Date.parse(`${date}T00:00:00Z`);
}

function fromUtc(ms: number): string {
	return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
	return fromUtc(toUtc(date) + days * DAY_MS);
}

function daysBetween(from: string, to: string): number {
	return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

const EARLY_INCOME_DAYS: Record<Cadence, number> = { monthly: 3, biweekly: 2, weekly: 1 };

/** The last days of a cycle (3 monthly, 2 biweekly, 1 weekly), today included. */
export function isEarlyIncomeWindow(cadence: Cadence, today: string, endDate: string): boolean {
	return daysBetween(today, endDate) < EARLY_INCOME_DAYS[cadence];
}
export function monthName(date: string): string {
	return MONTH_NAMES[Number(date.split("-")[1]) - 1];
}

/** The month `delta` months from `month` ("2026-11" and 3 is "2027-02"; negative goes back). */
export function shiftMonth(month: string, delta: number): string {
	const [year, monthNumber] = month.split("-").map(Number);
	return fromUtc(Date.UTC(year, monthNumber - 1 + delta, 1)).slice(0, 7);
}

type MonthCell = {
	month: string;
	/** "ene" to "dic". */
	short: string;
	/** "marzo 2027". */
	label: string;
	/** A month before this one: it cannot be chosen. */
	past: boolean;
	current: boolean;
	selected: boolean;
};

/** The 12 months of `year` for a month picker: which are past, which is this one and which is chosen. */
export function monthsOfYear(year: number, today: string, selected: string): MonthCell[] {
	const thisMonth = today.slice(0, 7);
	return MONTHS.map((short, index) => {
		const month = `${year}-${String(index + 1).padStart(2, "0")}`;
		return {
			month,
			short,
			label: formatMonthYear(month),
			past: month < thisMonth,
			current: month === thisMonth,
			selected: month === selected,
		};
	});
}

/** "marzo 2027" for "2027-03". */
export function formatMonthYear(month: string): string {
	return `${monthName(month)} ${month.slice(0, 4)}`;
}
export function formatDay(date: string): string {
	const [, month, day] = date.split("-").map(Number);
	return `${day} ${MONTHS[month - 1]}`;
}

/** A past day, with its year only when it is not this year's: "22 jul" or "31 dic 2026". */
export function formatPastDay(date: string, today: string): string {
	const year = date.slice(0, 4);
	return year === today.slice(0, 4) ? formatDay(date) : `${formatDay(date)} ${year}`;
}

export function formatDayHeading(date: string, today: string): string {
	const weekday = WEEKDAYS[new Date(toUtc(date)).getUTCDay()] ?? "";
	if (date === today) return `Hoy · ${weekday} ${formatDay(date)}`;
	if (date === addDays(today, -1)) return `Ayer · ${weekday} ${formatDay(date)}`;
	return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${formatDay(date)}`;
}

export function formatRange(startDate: string, endDate: string): string {
	return `${formatDay(startDate)} → ${formatDay(endDate)}`;
}
/** How a recent movement dates itself: "hoy", "ayer", a weekday inside the week, else "12 oct". */
export function formatRecentDay(date: string, today: string): string {
	const daysAgo = daysBetween(date, today);
	if (daysAgo <= 0) return "hoy";
	if (daysAgo === 1) return "ayer";
	if (daysAgo < 7) return WEEKDAYS[new Date(toUtc(date)).getUTCDay()] ?? "";
	return formatPastDay(date, today);
}

export function formatDaysLeft(days: number): string {
	return days === 1 ? "queda 1 día" : `quedan ${days} días`;
}

/**
 * How Registrar names the cycle that ends on `endDate` and the next one. By month only when the
 * next one starts a month; a quincena that ends on the 15th is told by its real dates.
 */
export function cycleNames(endDate: string) {
	const nextStart = addDays(endDate, 1);
	const byMonth = nextStart.endsWith("-01");
	return {
		nextStart,
		current: byMonth
			? `lo que queda de ${monthName(endDate)}`
			: `lo que queda, hasta el ${formatDay(endDate)}`,
		next: byMonth ? monthName(nextStart) : "el próximo ciclo",
	};
}
