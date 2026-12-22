import { getLimaDate } from "@quipu/backend/shared/format";

const MONTHS = "ene. feb. mar. abr. may. jun. jul. ago. sept. oct. nov. dic.".split(" ");

/** «19 dic. 2027», the day in Lima. */
export function longDate(ms: number) {
	const [year, month, day] = getLimaDate(new Date(ms)).split("-").map(Number);
	return `${day} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

type PlayPlan = { interval: "month" | "year" | null; renews: boolean; expiresAt: number };

/** «Plan anual. Se renueva el 19 dic. 2027.», or «… Termina el …» once cancelled. */
export function planLine({ interval, renews, expiresAt }: PlayPlan) {
	const plan = interval === "year" ? "Plan anual. " : interval === "month" ? "Plan mensual. " : "";
	return `${plan}${renews ? "Se renueva" : "Termina"} el ${longDate(expiresAt)}.`;
}

/** «Ahorra 42%»: the yearly plan against twelve months. Null when it saves nothing. */
export function yearlySaving(monthly: number, yearly: number) {
	if (!(monthly > 0) || !(yearly > 0)) return null;
	const percent = Math.round((1 - yearly / (monthly * 12)) * 100);
	return percent > 0 ? percent : null;
}

/** The days of a free trial; Google Play may tell 14 days as 2 weeks. Null for any other length. */
export function trialDays({ unit, value }: { unit: string; value: number }) {
	if (unit === "DAY") return value;
	return unit === "WEEK" ? value * 7 : null;
}
