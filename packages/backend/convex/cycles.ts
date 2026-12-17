import { requireUser } from "./profiles";
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { getLimaDate } from "../shared/dates";
import { ensureOpenCycle } from "./model/cycles";

export const ensureOpen = mutation({
	args: {},
	returns: v.object({
		cycleId: v.id("cycles"),
		startDate: v.string(),
		endDate: v.string(),
	}),
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		const cycle = await ensureOpenCycle(ctx, getLimaDate(), userId);
		return { cycleId: cycle._id, startDate: cycle.startDate, endDate: cycle.endDate };
	},
});
