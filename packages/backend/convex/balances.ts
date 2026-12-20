import * as z from "zod/mini";
import { requireOpenCycle, getDayBudget } from "./cycles";
import { ConvexError, type Infer, v } from "convex/values";
import { addDays, coveredDays, daysBetween, fromUtc, toUtc } from "../shared/format";
import { CANNOT_ANSWER } from "../shared/messages";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, query } from "./_generated/server";
import { hasPlus } from "./model/plus";
import { reserveFreeQuestion } from "./rateLimits";
import { amounts, spendable, spendableAmounts, split } from "./schema";

const BAD_INPUT = "Revisa los datos e inténtalo otra vez.";

function requireDate(date: string) {
	if (!z.iso.date().safeParse(date).success) throw new ConvexError(BAD_INPUT);
}

export const getHome = query({
	args: { today: v.string() },
	returns: v.object({
		...amounts.fields,
		assigned: amounts,
		spent: spendableAmounts,
		split,
		startDate: v.string(),
		endDate: v.string(),
		daysLeft: v.number(),
		leftCents: v.number(),
		overCents: v.number(),
	}),
	handler: async (ctx, { today }) => {
		requireDate(today);
		const { cycle } = await requireOpenCycle(ctx, today);
		return getDayBudget(ctx, cycle, today);
	},
});

const forecastResult = v.union(
	v.null(),
	v.object({
		envelope: spendable,
		/** The day it runs out at its pace. */
		endsOn: v.string(),
		/** Whole soles the other envelope can give it and still last the cycle; 0 when it cannot. */
		moveCents: v.number(),
	}),
);
type Budget = Awaited<ReturnType<typeof getDayBudget>>;

const KEYS = { needs: "needsCents", wants: "wantsCents" } as const;

/**
 * The spendable envelope that runs out before the cycle's last day, at what it spent a day so far;
 * the first one, if both do. Null in the first days, with little spent, or when both last.
 */
export function forecastOf(
	budget: Budget,
	cycle: Doc<"cycles">,
	today: string,
): Infer<typeof forecastResult> {
	const day = daysBetween(cycle.startDate, today) + 1;
	const total = daysBetween(cycle.startDate, cycle.endDate) + 1;
	// What is left is for the days after today: today's spends are already out of it.
	const after = budget.daysLeft - 1;
	// Two or three days say nothing yet about the pace of the cycle.
	if (day < (total <= 7 ? 2 : 3)) return null;
	let short: { envelope: "needs" | "wants"; days: number } | null = null;
	for (const envelope of ["needs", "wants"] as const) {
		const key = KEYS[envelope];
		const balance = budget[key];
		const spent = budget.spent[key];
		// Already empty, Inicio says so; with less than a tenth spent, the pace is a guess.
		if (balance <= 0 || spent * 10 < budget.assigned[key]) continue;
		// The days Inicio says it reaches.
		const days = coveredDays(balance, spent, day);
		if (days < after && (!short || days < short.days)) short = { envelope, days };
	}
	if (!short) return null;
	const key = KEYS[short.envelope];
	const other = short.envelope === "needs" ? "wantsCents" : "needsCents";
	// What it needs to last at its pace, and what the other keeps for its own pace or for its plan.
	// The plan is the one before any move: once given, it is not asked again.
	const needed = Math.ceil((budget.spent[key] * after) / day) - budget[key];
	const moved = cycle.movedCents ?? 0;
	const plan = budget.assigned[other] + (short.envelope === "wants" ? moved : -moved);
	const kept = Math.max(
		Math.ceil((budget.spent[other] * after) / day),
		Math.ceil((plan * after) / total),
	);
	const spare = budget[other] - kept;
	const moveCents = Math.max(0, Math.floor(Math.min(needed, spare) / 100) * 100);
	return { envelope: short.envelope, endsOn: addDays(today, short.days), moveCents };
}

/** The cycle's warning: Quipu Plus. Null without Plus. */
export const forecast = query({
	args: { today: v.string() },
	returns: forecastResult,
	handler: async (ctx, { today }) => {
		requireDate(today);
		const { userId, cycle } = await requireOpenCycle(ctx, today);
		if (!(await hasPlus(ctx, userId))) return null;
		return forecastOf(await getDayBudget(ctx, cycle, today), cycle, today);
	},
});

/** «Taxi», « taxi » and «TAXÍ» are the same concept. */
function conceptKey(text: string) {
	return text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}

/** When a question asks about. The model only names it: the days are worked out here. */
export const PERIODS = [
	"unsaid",
	"current_cycle",
	"previous_cycle",
	"this_month",
	"last_month",
	"this_week",
	"last_week",
	"today",
	"yesterday",
	"since",
	"range",
] as const;
export const period = v.union(...PERIODS.map((name) => v.literal(name)));
const nullableNumber = v.union(v.number(), v.null());
/** A day as the person names it: «el 3 de noviembre», or «octubre» without a day. */
const dayRef = v.union(
	v.object({ day: nullableNumber, month: nullableNumber, year: nullableNumber }),
	v.null(),
);
const metric = v.union(v.literal("spent"), v.literal("income"), v.literal("saved"));

/** What the model read of a question. Only labels: every date and amount is worked out here. */
export const question = v.object({
	metric: v.union(metric, v.literal("left")),
	envelope: v.union(spendable, v.null()),
	concepts: v.union(v.array(v.string()), v.null()),
	period,
	from: dayRef,
	to: dayRef,
	singular: v.string(),
	plural: v.string(),
});
type Question = Infer<typeof question>;
type DayRef = NonNullable<Question["from"]>;

/** What a question is answered with. The numbers come from the movements, never from the model. */
export const answerResult = v.union(
	v.object({
		kind: v.literal("total"),
		metric,
		envelope: v.union(spendable, v.null()),
		period,
		from: v.string(),
		to: v.string(),
		totalCents: v.number(),
		count: v.number(),
		/** Cents in each week of 7 days from `from`, or in each month when it is longer than 62 days. */
		bars: v.array(v.number()),
		byMonth: v.boolean(),
		/** How the model counts what was asked: «viaje» and «viajes». */
		singular: v.string(),
		plural: v.string(),
	}),
	/** As Inicio shows it: each envelope, what it spent, and how far into the cycle. */
	v.object({
		kind: v.literal("left"),
		needsCents: v.number(),
		wantsCents: v.number(),
		spent: spendableAmounts,
		/** The day of the cycle, from 1. */
		day: v.number(),
		daysLeft: v.number(),
	}),
);
type Answer = Infer<typeof answerResult>;

const MAX_DAYS = 366;
const BY_MONTH_AFTER = 62;
const COUNTED = {
	spent: { kind: "expense", singular: "gasto", plural: "gastos" },
	income: { kind: "income", singular: "ingreso", plural: "ingresos" },
	saved: { kind: "saving", singular: "ahorro", plural: "ahorros" },
} as const;

const monthStart = (year: number, month: number) => fromUtc(Date.UTC(year, month - 1, 1));
const monthEnd = (year: number, month: number) => fromUtc(Date.UTC(year, month, 0));

/**
 * The date of a day the person named, or null when it does not exist. What they leave out comes
 * from `base`: a start is the last such day up to it, «diciembre» in January is last year's; an end
 * is the first such day from it, «del 20 de diciembre al 5 de enero» ends in the next year. A month
 * without a day starts on its first day and ends on its last.
 */
function namedDay(ref: DayRef, base: string, side: "from" | "to"): string | null {
	const valid = (n: number | null, min: number, max: number) =>
		n === null || (Number.isInteger(n) && n >= min && n <= max);
	if (!valid(ref.day, 1, 31) || !valid(ref.month, 1, 12) || !valid(ref.year, 2000, 2100))
		return null;
	const [baseYear, baseMonth] = base.split("-").map(Number);
	// Months since year 0, so stepping one back from January is December of the year before.
	const said = (ref.year ?? baseYear) * 12 + (ref.month ?? baseMonth) - 1;
	const step = ref.year !== null ? 0 : ref.month === null ? 1 : 12;
	for (const months of step ? [said, said + (side === "from" ? -step : step)] : [said]) {
		const [year, month] = [Math.floor(months / 12), (months % 12) + 1];
		const last = Number(monthEnd(year, month).slice(8));
		if (ref.day !== null && ref.day > last) continue;
		const date = fromUtc(Date.UTC(year, month - 1, ref.day ?? (side === "from" ? 1 : last)));
		if (!step || (side === "from" ? date <= base : date >= base)) return date;
	}
	return null;
}

/**
 * The days a question is about, up to today and at most a year. Null when there is no such time: a
 * day that does not exist, or one still to come.
 */
export function resolvePeriod(
	{ period: said, from: fromRef, to: toRef }: Pick<Question, "period" | "from" | "to">,
	today: string,
	cycle: { startDate: string },
	previous: { startDate: string; endDate: string } | null,
): { from: string; to: string } | null {
	const [year, month] = today.split("-").map(Number);
	const monday = addDays(today, -((new Date(toUtc(today)).getUTCDay() + 6) % 7));
	const yesterday = addDays(today, -1);
	let range: { from: string; to: string } | null = null;
	if (said === "unsaid" || said === "current_cycle") range = { from: cycle.startDate, to: today };
	else if (said === "previous_cycle")
		range = previous && { from: previous.startDate, to: previous.endDate };
	else if (said === "this_month") range = { from: monthStart(year, month), to: today };
	else if (said === "last_month")
		range = { from: monthStart(year, month - 1), to: monthEnd(year, month - 1) };
	else if (said === "this_week") range = { from: monday, to: today };
	else if (said === "last_week") range = { from: addDays(monday, -7), to: addDays(monday, -1) };
	else if (said === "today") range = { from: today, to: today };
	else if (said === "yesterday") range = { from: yesterday, to: yesterday };
	else {
		const from = fromRef && namedDay(fromRef, today, "from");
		// «En octubre» names one month: it ends where it starts.
		const end = toRef ?? fromRef;
		const to = said === "since" ? today : from && end && namedDay(end, from, "to");
		// Only dates with their year can end before they start: said backwards, they are turned.
		if (from && to) range = from <= to ? { from, to } : { from: to, to: from };
	}
	if (!range) return null;
	const to = range.to > today ? today : range.to;
	if (range.from > to || daysBetween(range.from, to) >= MAX_DAYS) return null;
	return { from: range.from, to };
}

/**
 * Answers a question with the person's movements, in cents: a sum of every movement of those days,
 * never of what a search found. Quipu Gratis counts it among the 3 of the month; one that cannot be
 * answered fails and counts nothing, as the whole mutation is undone.
 */
export const answer = internalMutation({
	args: { today: v.string(), question },
	returns: answerResult,
	handler: async (ctx, { today, question: asked }): Promise<Answer> => {
		const { userId, cycle } = await requireOpenCycle(ctx, today);
		if (!(await hasPlus(ctx, userId))) await reserveFreeQuestion(ctx, userId, today);
		if (asked.metric === "left") {
			const budget = await getDayBudget(ctx, cycle, today);
			return {
				kind: "left",
				needsCents: budget.needsCents,
				wantsCents: budget.wantsCents,
				spent: budget.spent,
				day: daysBetween(cycle.startDate, today) + 1,
				daysLeft: budget.daysLeft,
			};
		}
		const previous = await ctx.db
			.query("cycles")
			.withIndex("by_user_start", (q) => q.eq("userId", userId).lt("startDate", cycle.startDate))
			.order("desc")
			.first();
		const range = resolvePeriod(asked, today, cycle, previous);
		if (!range) throw new ConvexError(CANNOT_ANSWER);
		const { from, to } = range;
		const counted = COUNTED[asked.metric];
		const envelope = asked.metric === "spent" ? asked.envelope : null;
		// No concepts, like null, is everything: an empty list would answer S/ 0.
		const wanted = asked.concepts?.length ? new Set(asked.concepts.map(conceptKey)) : null;
		const byMonth = daysBetween(from, to) + 1 > BY_MONTH_AFTER;
		const monthIndex = (date: string) => {
			const [y, m] = date.split("-").map(Number);
			return y * 12 + m;
		};
		const barOf = (date: string) =>
			byMonth ? monthIndex(date) - monthIndex(from) : Math.floor(daysBetween(from, date) / 7);
		const bars = Array.from({ length: barOf(to) + 1 }, () => 0);
		let totalCents = 0;
		let count = 0;
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_userId_kind_date", (q) =>
				q.eq("userId", userId).eq("kind", counted.kind).gte("date", from).lte("date", to),
			)) {
			if (envelope && (row.kind !== "expense" || row.envelope !== envelope)) continue;
			if (wanted && !wanted.has(conceptKey(row.note ?? ""))) continue;
			bars[barOf(row.date)] += row.amountCents;
			totalCents += row.amountCents;
			count += 1;
		}
		return {
			kind: "total",
			metric: asked.metric,
			envelope,
			period: asked.period,
			from,
			to,
			totalCents,
			count,
			bars,
			byMonth,
			singular: asked.singular.trim() || counted.singular,
			plural: asked.plural.trim() || counted.plural,
		};
	},
});
