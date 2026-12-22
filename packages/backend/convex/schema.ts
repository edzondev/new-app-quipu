import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const plan = v.object({
	cadence: v.union(v.literal("monthly"), v.literal("biweekly"), v.literal("weekly")),
	cycleStartDay: v.union(v.number(), v.literal("last")),
	incomeCents: v.optional(v.number()),
});

export const split = v.object({
	needs: v.number(),
	wants: v.number(),
	savings: v.number(),
});

export const amounts = v.object({
	needsCents: v.number(),
	wantsCents: v.number(),
	savingsCents: v.number(),
});

export const spendableAmounts = v.object({
	needsCents: v.number(),
	wantsCents: v.number(),
});

export const envelope = v.union(v.literal("needs"), v.literal("wants"), v.literal("savings"));
export const spendable = v.union(v.literal("needs"), v.literal("wants"));
export const extraType = v.union(
	v.literal("gratification"),
	v.literal("bonus"),
	v.literal("repayment"),
	v.literal("other"),
);

export const movementKind = v.union(v.literal("expense"), v.literal("income"), v.literal("saving"));

const movement = {
	cycleId: v.id("cycles"),
	userId: v.string(),
	amountCents: v.number(),
	date: v.string(),
	note: v.optional(v.string()),
};

export default defineSchema({
	profiles: defineTable({
		userId: v.string(),
		plan: v.optional(plan),
		/** The version of the Términos and the Privacidad the person accepted last, and when. */
		terms: v.optional(v.object({ version: v.string(), acceptedAt: v.number() })),
	}).index("by_userId", ["userId"]),

	cycles: defineTable({
		userId: v.string(),
		startDate: v.string(),
		endDate: v.string(),
		closedAt: v.optional(v.number()),
		split,
		envelopes: amounts,
		carryIn: spendableAmounts,
		/** Cents moved from Necesidades to Gustos in this cycle; below zero, the other way. */
		movedCents: v.optional(v.number()),
	}).index("by_user_start", ["userId", "startDate"]),

	transactions: defineTable(
		v.union(
			v.object({
				...movement,
				kind: v.literal("expense"),
				envelope: spendable,
			}),
			v.object({
				...movement,
				kind: v.literal("income"),
				extraType: v.optional(extraType),
				toSavings: v.optional(v.boolean()),
				forNextCycle: v.optional(v.boolean()),
				allocation: amounts,
			}),
			v.object({
				...movement,
				kind: v.literal("saving"),
				goalId: v.optional(v.id("goals")),
				auto: v.optional(v.literal(true)),
			}),
		),
	)
		.index("by_cycleId", ["cycleId"])
		.index("by_forNextCycle_cycleId", ["forNextCycle", "cycleId"])
		.index("by_userId_kind_date", ["userId", "kind", "date"])
		.index("by_goalId", ["goalId"]),

	// Apart from their movement: a vector weighs about 14 KB and only the vector search reads it.
	transactionEmbeddings: defineTable({
		transactionId: v.id("transactions"),
		userId: v.string(),
		embedding: v.array(v.float64()),
	})
		.index("by_transactionId", ["transactionId"])
		.index("by_userId", ["userId"])
		.vectorIndex("by_embedding", {
			vectorField: "embedding",
			dimensions: 1536,
			filterFields: ["userId"],
		}),

	// What the person said once: «Yape a doña Rosa es Mercado». Spends whose concept says `match`
	// are saved with `note`, if it has one, and in `envelope`.
	rules: defineTable({
		userId: v.string(),
		match: v.string(),
		/** `match` as `ruleKey` leaves it: one rule for each. */
		key: v.string(),
		note: v.optional(v.string()),
		envelope: spendable,
	}).index("by_userId_key", ["userId", "key"]),

	goals: defineTable({
		userId: v.string(),
		name: v.string(),
		targetCents: v.number(),
		targetMonth: v.optional(v.string()),
	}).index("by_userId", ["userId"]),

	// Quipu Plus bought in Google Play, as RevenueCat's webhook last told it. Only that webhook writes it.
	playSubscriptions: defineTable({
		userId: v.string(),
		productId: v.string(),
		/** Plus lasts until here: a cancelled plan keeps it to the end of what was paid. */
		expiresAt: v.number(),
		renews: v.boolean(),
		/** When RevenueCat made the event written here: an older one that arrives later is skipped. */
		eventAt: v.number(),
	}).index("by_userId", ["userId"]),
});
