import { requireUser } from "./profiles";
import { v } from "convex/values";
import { action, internalMutation, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { authComponent, createAuth } from "./auth";
import { deletePolarCustomer } from "./polar";
const BATCH_SIZE = 1000;
// A vector weighs about 14 KB, and a mutation reads at most 16 MiB.
const VECTOR_BATCH_SIZE = 200;

async function erase(ctx: MutationCtx, user: { _id: string; email: string }) {
	const userId = user._id;
	const { adapter, internalAdapter } = await createAuth(ctx).$context;
	for (const [table, query, batchSize] of [
		[
			"transactions",
			ctx.db.query("transactions").withIndex("by_userId_kind_date", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
		// After the movements: without its movement, a vector still being made is not saved.
		[
			"transactionEmbeddings",
			ctx.db.query("transactionEmbeddings").withIndex("by_userId", (q) => q.eq("userId", userId)),
			VECTOR_BATCH_SIZE,
		],
		[
			"cycles",
			ctx.db.query("cycles").withIndex("by_user_start", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
		[
			"goals",
			ctx.db.query("goals").withIndex("by_userId", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
		[
			"rules",
			ctx.db.query("rules").withIndex("by_userId_key", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
		// Plus from Google Play keeps billing until the person cancels it there: Quipu cannot.
		[
			"playSubscriptions",
			ctx.db.query("playSubscriptions").withIndex("by_userId", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
		[
			"profiles",
			ctx.db.query("profiles").withIndex("by_userId", (q) => q.eq("userId", userId)),
			BATCH_SIZE,
		],
	] as const) {
		const rows = await query.take(batchSize);
		for (const row of rows) await ctx.db.delete(table, row._id);
		if (rows.length === batchSize) {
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
// Polar first: if it fails nothing is erased and the person can try again. Done the other way,
// a failure would leave a paid subscription running for an account that no longer exists.
export const deleteAccount = action({
	args: {},
	returns: v.null(),
	handler: async (ctx): Promise<null> => {
		const { _id: userId } = await requireUser(ctx);
		await deletePolarCustomer(ctx, userId);
		return await ctx.runMutation(internal.accountDeletion.continueDeletion, { userId });
	},
});
