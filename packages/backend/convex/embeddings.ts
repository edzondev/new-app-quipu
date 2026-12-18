import { openai } from "@ai-sdk/openai";
import { embed } from "ai";
import { ConvexError, type Infer, v } from "convex/values";
import * as z from "zod/mini";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
	action,
	type ActionCtx,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { requireUser } from "./profiles";
import { envelope, movementKind } from "./schema";

const TIMEOUT_MS = 5_000;
const SEARCH_LIMIT = 20;

/** What a person writes or says to the AI: something, and not a whole page. */
const phraseSchema = z.string().check(z.trim(), z.minLength(1), z.maxLength(300));

/** Goes before every call to OpenAI: the phrase, once it is valid and the person's limit allows it. */
export async function startAiCall(ctx: ActionCtx, userId: string, text: string) {
	const phrase = phraseSchema.safeParse(text);
	if (!phrase.success) throw new ConvexError("Revisa los datos e inténtalo otra vez.");
	await ctx.runMutation(internal.rateLimits.reserveAiCall, { userId });
	return phrase.data;
}

export async function embedText(value: string) {
	const { embedding } = await embed({
		model: openai.embedding("text-embedding-3-small"),
		value,
		abortSignal: AbortSignal.timeout(TIMEOUT_MS),
	});
	return embedding;
}

async function findEmbedding(ctx: MutationCtx, transactionId: Id<"transactions">) {
	return await ctx.db
		.query("transactionEmbeddings")
		.withIndex("by_transactionId", (q) => q.eq("transactionId", transactionId))
		.first();
}

export async function deleteEmbedding(ctx: MutationCtx, transactionId: Id<"transactions">) {
	const row = await findEmbedding(ctx, transactionId);
	if (row) await ctx.db.delete("transactionEmbeddings", row._id);
}

/**
 * Makes the vector of a movement's concept after the mutation ends, so saving never waits for
 * OpenAI. The old vector goes first: if OpenAI fails, the movement has none instead of a wrong one.
 * When editing, `before` is the concept it had: the vector of the same concept is still right.
 */
export async function refreshEmbedding(
	ctx: MutationCtx,
	transactionId: Id<"transactions">,
	note: string | undefined,
	before?: string,
) {
	if (note === before && (await findEmbedding(ctx, transactionId))) return;
	await deleteEmbedding(ctx, transactionId);
	// Without the concept: Convex keeps the arguments for days, also after deleting the account.
	if (note) await ctx.scheduler.runAfter(0, internal.embeddings.generate, { transactionId });
}

export const getNote = internalQuery({
	args: { transactionId: v.id("transactions") },
	returns: v.union(v.string(), v.null()),
	handler: async (ctx, { transactionId }) =>
		(await ctx.db.get("transactions", transactionId))?.note ?? null,
});

export const generate = internalAction({
	args: { transactionId: v.id("transactions") },
	returns: v.null(),
	handler: async (ctx, { transactionId }): Promise<null> => {
		const note: string | null = await ctx.runQuery(internal.embeddings.getNote, { transactionId });
		if (!note) return null;
		const embedding = await embedText(note);
		return await ctx.runMutation(internal.embeddings.save, { transactionId, note, embedding });
	},
});

/** The movement may have been edited or deleted meanwhile: its vector is only for the concept it has now. */
export const save = internalMutation({
	args: {
		transactionId: v.id("transactions"),
		note: v.string(),
		embedding: v.array(v.float64()),
	},
	returns: v.null(),
	handler: async (ctx, { transactionId, note, embedding }) => {
		const transaction = await ctx.db.get("transactions", transactionId);
		if (transaction?.note !== note) return null;
		await deleteEmbedding(ctx, transactionId);
		await ctx.db.insert("transactionEmbeddings", {
			transactionId,
			userId: transaction.userId,
			embedding,
		});
		return null;
	},
});

// Written out, not inferred: the actions below call functions of this same file.
type FoundMovement = Infer<typeof foundMovement>;
const foundMovement = v.object({
	id: v.id("transactions"),
	kind: movementKind,
	amountCents: v.number(),
	date: v.string(),
	note: v.union(v.string(), v.null()),
	envelope: v.union(envelope, v.null()),
});

/** The movements of some vectors, in the same order. Checks the owner again, on the movement itself. */
export const loadMovements = internalQuery({
	args: { userId: v.string(), ids: v.array(v.id("transactionEmbeddings")) },
	returns: v.array(foundMovement),
	handler: async (ctx, { userId, ids }) => {
		const movements = [];
		for (const id of ids) {
			const vector = await ctx.db.get("transactionEmbeddings", id);
			const row = vector && (await ctx.db.get("transactions", vector.transactionId));
			if (row?.userId !== userId) continue;
			movements.push({
				id: row._id,
				kind: row.kind,
				amountCents: row.amountCents,
				date: row.date,
				note: row.note ?? null,
				envelope:
					row.kind === "expense"
						? row.envelope
						: row.kind === "saving"
							? ("savings" as const)
							: null,
			});
		}
		return movements;
	},
});

/** The person's movements whose concept means something close to `text`, the closest first. */
export async function findSimilar(
	ctx: ActionCtx,
	userId: string,
	text: string,
	limit: number,
): Promise<FoundMovement[]> {
	const found = await ctx.vectorSearch("transactionEmbeddings", "by_embedding", {
		vector: await embedText(text),
		limit,
		filter: (q) => q.eq("userId", userId),
	});
	return await ctx.runQuery(internal.embeddings.loadMovements, {
		userId,
		ids: found.map((row) => row._id),
	});
}

/**
 * Search by meaning. It gives the closest movements, not all of them: never use it for sums,
 * balances or totals. Those come from `balances` and `transactions`.
 */
export const search = action({
	args: { text: v.string() },
	returns: v.array(foundMovement),
	handler: async (ctx, { text }): Promise<FoundMovement[]> => {
		const { _id: userId } = await requireUser(ctx);
		const phrase = await startAiCall(ctx, userId, text);
		return await findSimilar(ctx, userId, phrase, SEARCH_LIMIT);
	},
});
