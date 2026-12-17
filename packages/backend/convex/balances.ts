import * as z from "zod/mini";
import { requireOpenCycle, getDayBudget } from "./cycles";
import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { amounts } from "./schema";
export const getHome = query({
	args: { today: v.string() },
	returns: v.object({
		...amounts.fields,
		assigned: amounts,
		daysLeft: v.number(),
		leftCents: v.number(),
	}),
	handler: async (ctx, { today }) => {
		if (!z.iso.date().safeParse(today).success)
			throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		const { cycle } = await requireOpenCycle(ctx, today);
		return getDayBudget(ctx, cycle, today);
	},
});
