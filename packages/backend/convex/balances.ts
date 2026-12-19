import * as z from "zod/mini";
import { requireOpenCycle, getDayBudget } from "./cycles";
import { ConvexError, v } from "convex/values";
import { daysBetween } from "../shared/format";
import { internalQuery, query } from "./_generated/server";
import { amounts, spendableAmounts, split } from "./schema";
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
		if (!z.iso.date().safeParse(today).success)
			throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		const { cycle } = await requireOpenCycle(ctx, today);
		return getDayBudget(ctx, cycle, today);
	},
});

/** «Taxi», « taxi » and «TAXÍ» are the same concept. */
function conceptKey(text: string) {
	return text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}

/**
 * What was spent in the open cycle, in everything or in these concepts, and in each week of 7 days
 * since it began. It adds up every spend of the cycle: never only what a search found.
 */
export const spending = internalQuery({
	args: { today: v.string(), concepts: v.union(v.array(v.string()), v.null()) },
	returns: v.object({ totalCents: v.number(), count: v.number(), weeks: v.array(v.number()) }),
	handler: async (ctx, { today, concepts }) => {
		const { cycle } = await requireOpenCycle(ctx, today);
		// No concepts, like null, is everything spent: an empty list would answer S/ 0.
		const wanted = concepts?.length ? new Set(concepts.map(conceptKey)) : null;
		const weekOf = (date: string) => Math.floor(daysBetween(cycle.startDate, date) / 7);
		const weeks = Array.from({ length: weekOf(today) + 1 }, () => 0);
		let totalCents = 0;
		let count = 0;
		for await (const row of ctx.db
			.query("transactions")
			.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))) {
			if (row.kind !== "expense" || (wanted && !wanted.has(conceptKey(row.note ?? "")))) continue;
			const week = Math.min(weekOf(row.date), weeks.length - 1);
			weeks[week] += row.amountCents;
			totalCents += row.amountCents;
			count += 1;
		}
		return { totalCents, count, weeks };
	},
});
