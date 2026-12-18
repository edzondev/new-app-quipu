import { addDays, toUtc } from "@quipu/backend/shared/format";

const WEEKDAYS = "Domingo Lunes Martes Miércoles Jueves Viernes Sábado".split(" ");

/** «Hoy», «Ayer» or «Miércoles 16». */
export function dayHeading(date: string, today: string): string {
	if (date === today) return "Hoy";
	if (date === addDays(today, -1)) return "Ayer";
	const day = new Date(toUtc(date));
	return `${WEEKDAYS[day.getUTCDay()]} ${day.getUTCDate()}`;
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
