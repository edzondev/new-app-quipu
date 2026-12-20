// Months as Peru writes them: «setiembre».
export const MONTH_NAMES =
	"enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(
		" ",
	);

/** «noviembre» for a `YYYY-MM-DD` date. */
export function monthOf(date: string): string {
	return MONTH_NAMES[Number(date.split("-")[1]) - 1] ?? "";
}

/** «15 ene.» for a `YYYY-MM-DD` date. */
export function dayMonth(date: string): string {
	return `${Number(date.split("-")[2])} ${monthOf(date).slice(0, 3)}.`;
}
