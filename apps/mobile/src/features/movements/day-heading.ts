import { addDays, toUtc } from "@quipu/backend/shared/format";

const WEEKDAYS = "Dom Lun Mar Mié Jue Vie Sáb".split(" ");
const MONTHS = "ene feb mar abr may jun jul ago set oct nov dic".split(" ");

/** «Hoy», «Ayer» or «Sáb 14 dic». */
export function dayHeading(date: string, today: string): string {
	if (date === today) return "Hoy";
	if (date === addDays(today, -1)) return "Ayer";
	const [, month = 1, day = 1] = date.split("-").map(Number);
	return `${WEEKDAYS[new Date(toUtc(date)).getUTCDay()]} ${day} ${MONTHS[month - 1]}`;
}

/** Rows that come newest first, grouped by day in the same order. */
export function groupByDay<Row extends { date: string }>(rows: Row[], today: string) {
	const groups: { title: string; data: Row[] }[] = [];
	let lastDate = "";
	for (const row of rows) {
		const last = groups.at(-1);
		if (last && row.date === lastDate) last.data.push(row);
		else groups.push({ title: dayHeading(row.date, today), data: [row] });
		lastDate = row.date;
	}
	return groups;
}
