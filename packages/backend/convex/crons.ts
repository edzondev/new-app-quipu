import { cronJobs } from "convex/server";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Resend's component keeps every email it sends. The Política de Privacidad says «hasta 7 días»: 6
 * here, and up to one more until the next run. Its other cleanup, `cleanupOldEmails`, skips the sent
 * ones: only Resend's webhook marks them as done, and Quipu does not use it.
 */
export const deleteOldEmails = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		await ctx.runMutation(components.resend.lib.cleanupAbandonedEmails, { olderThan: 6 * DAY_MS });
		return null;
	},
});

const crons = cronJobs();
crons.interval("delete old emails", { hours: 24 }, internal.crons.deleteOldEmails, {});
export default crons;
