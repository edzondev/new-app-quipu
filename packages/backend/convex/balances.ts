import { v } from "convex/values";
import { isoDateSchema } from "../shared/dates";
import { query } from "./_generated/server";
import { getDayBudget } from "./model/budget";
import { requireOpenCycle } from "./model/cycles";
import { parseInput } from "./model/input";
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
		parseInput(isoDateSchema, today);
		const { cycle } = await requireOpenCycle(ctx, today);
		return getDayBudget(ctx, cycle, today);
	},
});
