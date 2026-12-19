// What the answer to a question shows. Apart from the sheet so Vitest can run it.
import type { api } from "@quipu/backend/convex/_generated/api";
import { addDays } from "@quipu/backend/shared/format";
import type { FunctionReturnType } from "convex/server";
import { ENVELOPE_LABELS } from "@/lib/budget";
import { dayMonth, MONTH_NAMES, monthOf } from "@/lib/months";

/** What a phrase was read as: movements, a rule, a question, or its answer. */
export type Reading = FunctionReturnType<typeof api.interpreter.interpret>;
/** What a question was answered with: a total of some days, or what is left. */
export type Answer = Extract<Reading, { kind: "answer" }>["answer"];
export type Total = Extract<Answer, { kind: "total" }>;
/** A rule said to confirm: «Yape a doña Rosa siempre es mercado». */
export type SaidRule = Extract<Reading, { kind: "rule" }>["rule"];

/** q-weeks: the bar of the week that spent the most is this tall, in points. */
const TALLEST = 80;
/** A week that spent something never looks empty. */
const SHORTEST = 4;

/** Each week's bar, in points, measured against the week that spent the most. */
export function barHeights(weeks: number[]): number[] {
	const most = Math.max(0, ...weeks);
	return weeks.map((cents) =>
		cents > 0 ? Math.max(SHORTEST, Math.round((cents / most) * TALLEST)) : 0,
	);
}

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Under each bar: S1, S2… by weeks; Set, Oct… by months. */
export function barLabels({ bars, byMonth, from }: Total): string[] {
	const first = Number(from.split("-")[1]) - 1;
	return bars.map((_, index) =>
		byMonth ? capitalized((MONTH_NAMES[(first + index) % 12] ?? "").slice(0, 3)) : `S${index + 1}`,
	);
}

/** «19 dic.», with its year when it is not this one. */
function shortDay(date: string, today: string) {
	const year = date.slice(0, 4);
	return year === today.slice(0, 4) ? dayMonth(date) : `${dayMonth(date)} ${year}`;
}

/** The days an answer is about: «este ciclo», «noviembre» or «1 set. – 19 dic.». */
export function periodLabel({ period, from, to }: Total, today: string): string {
	if (period === "unsaid" || period === "current_cycle") return "este ciclo";
	if (period === "previous_cycle") return "ciclo anterior";
	if (period === "this_week") return "esta semana";
	if (period === "last_week") return "semana pasada";
	if (period === "today") return "hoy";
	if (period === "yesterday") return "ayer";
	// A whole month, or this one up to today.
	const wholeMonth =
		from.endsWith("-01") &&
		from.slice(0, 7) === to.slice(0, 7) &&
		(to === today || addDays(to, 1).endsWith("-01"));
	if (wholeMonth) {
		const month = monthOf(from);
		return from.slice(0, 4) === today.slice(0, 4) ? month : `${month} ${from.slice(0, 4)}`;
	}
	if (from === to) return shortDay(from, today);
	return `${shortDay(from, today)} – ${shortDay(to, today)}`;
}

/** Above the amount: what was asked about and when. «Gustos · este ciclo», «Noviembre». */
export function answerEyebrow(answer: Total, today: string): string {
	const when = periodLabel(answer, today);
	if (answer.metric === "income") return `Ingresos · ${when}`;
	if (answer.metric === "saved") return `Ahorro · ${when}`;
	if (answer.envelope) return `${ENVELOPE_LABELS[answer.envelope]} · ${when}`;
	return capitalized(when);
}

/** «Te queda · faltan 27 días». */
export function leftEyebrow(daysLeft: number): string {
	return daysLeft === 1 ? "Te queda · falta 1 día" : `Te queda · faltan ${daysLeft} días`;
}
