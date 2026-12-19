import { v } from "convex/values";
import { internalMutation, internalQuery, type MutationCtx, query } from "./_generated/server";
import { getPlayRow, getPlusStatus, hasPlus, plusStatus } from "./model/plus";
import type { PlayRow } from "./model/revenueCat";
import { requireUser } from "./profiles";

/** The signed-in person's Plus, for Ajustes on both apps. Null without Plus. */
export const status = query({
	args: {},
	returns: plusStatus,
	handler: async (ctx) => {
		const { _id: userId } = await requireUser(ctx);
		return await getPlusStatus(ctx, userId);
	},
});

/** For actions, which cannot read the tables. */
export const has = internalQuery({
	args: { userId: v.string() },
	returns: v.boolean(),
	handler: (ctx, { userId }) => hasPlus(ctx, userId),
});

/**
 * RevenueCat retries and may repeat or reorder events. A repeat writes the same row again; an
 * event older than the one written is skipped. Equal times apply, in the order they arrive.
 */
async function writeRow(ctx: MutationCtx, row: PlayRow) {
	const stored = await getPlayRow(ctx, row.userId);
	if (!stored) await ctx.db.insert("playSubscriptions", row);
	else if (row.eventAt >= stored.eventAt) await ctx.db.patch("playSubscriptions", stored._id, row);
}

const playRow = {
	userId: v.string(),
	productId: v.string(),
	expiresAt: v.number(),
	renews: v.boolean(),
	eventAt: v.number(),
};

export const recordPlay = internalMutation({
	args: playRow,
	returns: v.null(),
	handler: async (ctx, row) => {
		await writeRow(ctx, row);
		return null;
	},
});

/** The Play account now belongs to other people of ours: its Plus goes with it. */
export const transferPlay = internalMutation({
	args: { from: v.array(v.string()), to: v.array(v.string()), eventAt: v.number() },
	returns: v.null(),
	handler: async (ctx, { from, to, eventAt }) => {
		for (const userId of from) {
			const stored = await getPlayRow(ctx, userId);
			if (!stored || stored.eventAt > eventAt) continue;
			await ctx.db.delete("playSubscriptions", stored._id);
			const { productId, expiresAt, renews } = stored;
			for (const next of to)
				await writeRow(ctx, { userId: next, productId, expiresAt, renews, eventAt });
		}
		return null;
	},
});
