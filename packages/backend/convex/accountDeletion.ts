import { requireUser } from "./profiles";
import { v } from "convex/values";
import { mutation, internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { authComponent, createAuth } from "./auth";
const BATCH_SIZE = 1000;

async function erase(ctx: MutationCtx, user: { _id: string; email: string }) {
	const userId = user._id;
	const { adapter, internalAdapter } = await createAuth(ctx).$context;
	for (const query of [
		ctx.db.query("transactions").withIndex("by_userId_kind", (q) => q.eq("userId", userId)),
		ctx.db.query("cycles").withIndex("by_user_closedAt", (q) => q.eq("userId", userId)),
		ctx.db.query("goals").withIndex("by_userId", (q) => q.eq("userId", userId)),
		ctx.db.query("profiles").withIndex("by_userId", (q) => q.eq("userId", userId)),
	]) {
		const rows = await query.take(BATCH_SIZE);
		for (const row of rows) {
			if ("cycleId" in row) await ctx.db.delete("transactions", row._id);
			else if ("startDate" in row) await ctx.db.delete("cycles", row._id);
			else if ("targetCents" in row) await ctx.db.delete("goals", row._id);
			else await ctx.db.delete("profiles", row._id);
		}
		if (rows.length === BATCH_SIZE) {
			await internalAdapter.deleteUserSessions(userId);
			await ctx.scheduler.runAfter(0, internal.accountDeletion.continueDeletion, { userId });
			return null;
		}
	}
	await adapter.deleteMany({ model: "passkey", where: [{ field: "userId", value: userId }] });
	for (const type of ["sign-in", "email-verification"])
		await internalAdapter.deleteVerificationByIdentifier(type + "-otp-" + user.email);
	await internalAdapter.deleteUserSessions(userId);
	await internalAdapter.deleteUser(userId);
	return null;
}
export const continueDeletion = internalMutation({
	args: { userId: v.string() },
	returns: v.null(),
	handler: async (ctx, { userId }) => {
		const user = await authComponent.getAnyUserById(ctx, userId);
		return user ? erase(ctx, user) : null;
	},
});
export const deleteAccount = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const user = await requireUser(ctx);
		return erase(ctx, user);
	},
});
