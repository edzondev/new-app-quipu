import { DAY, HOUR, MINUTE, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { ConvexError, type Infer, v } from "convex/values";
import { PROVIDER } from "../shared/legal";
import { DAILY_LIMIT, MONTHLY_QUESTIONS } from "../shared/messages";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";

const TOO_FAST = "Vas muy rápido. Espera un momento.";

const limiter = new RateLimiter(components.rateLimiter, {
	codeEvery90s: { kind: "token bucket", rate: 1, period: 90 * SECOND, capacity: 1 },
	codesPerHour: { kind: "fixed window", rate: 6, period: HOUR },

	// For everyone together: whoever reports may have no session. It bounds what a stranger can write.
	clientErrors: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },

	// For everyone together, as whoever claims may have no session: each sheet sends emails.
	claims: { kind: "token bucket", rate: 20, period: HOUR, capacity: 20 },

	writes: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },

	aiPerMinute: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 20 },
	// The day starts at midnight in Lima (UTC−5). Without `start`, it starts at a random hour.
	aiPerDay: { kind: "fixed window", rate: 300, period: DAY, start: 5 * HOUR },
});

const resultValidator = v.object({
	ok: v.boolean(),
	waitMs: v.number(),
	limit: v.union(v.literal("90s"), v.literal("hour"), v.null()),
});

function reject(waitMs: number, limit: "90s" | "hour"): Infer<typeof resultValidator> {
	return { ok: false, waitMs, limit };
}

export const reserveCodeSend = internalMutation({
	args: { email: v.string() },
	returns: resultValidator,
	handler: async (ctx, { email }): Promise<Infer<typeof resultValidator>> => {
		const hour = await limiter.check(ctx, "codesPerHour", { key: email });
		if (!hour.ok) return reject(hour.retryAfter, "hour");
		const short = await limiter.limit(ctx, "codeEvery90s", { key: email });
		if (!short.ok) return reject(short.retryAfter, "90s");
		await limiter.limit(ctx, "codesPerHour", { key: email });
		return { ok: true, waitMs: 0, limit: null };
	},
});

export async function limitWrites(ctx: MutationCtx, userId: string, count = 1) {
	const result = await limiter.limit(ctx, "writes", { key: userId, count });
	if (!result.ok) throw new ConvexError(TOO_FAST);
}

/** Whether one more error of the app fits in the logs. */
export async function acceptClientError(ctx: MutationCtx) {
	return (await limiter.limit(ctx, "clientErrors")).ok;
}

export async function limitClaims(ctx: MutationCtx) {
	const { ok } = await limiter.limit(ctx, "claims");
	if (!ok) {
		throw new ConvexError(
			`No pudimos recibirlo ahora. Inténtalo más tarde o escríbenos a ${PROVIDER.email}.`,
		);
	}
}

/** One for every call that OpenAI charges for. Rejecting undoes both counts: the mutation fails whole. */
export const reserveAiCall = internalMutation({
	args: { userId: v.string() },
	returns: v.null(),
	handler: async (ctx, { userId }) => {
		const day = await limiter.limit(ctx, "aiPerDay", { key: userId });
		if (!day.ok) throw new ConvexError(DAILY_LIMIT);
		const minute = await limiter.limit(ctx, "aiPerMinute", { key: userId });
		if (!minute.ok) throw new ConvexError(TOO_FAST);
		return null;
	},
});

const FREE_QUESTIONS = 3;

/**
 * Quipu Gratis answers 3 questions a month. The month starts on the 1st at midnight in Lima, and
 * every month has its own count, as their lengths differ.
 */
export async function reserveFreeQuestion(ctx: MutationCtx, userId: string, today: string) {
	const [year, month] = today.split("-").map(Number);
	const start = Date.UTC(year, month - 1, 1, 5);
	const result = await limiter.limit(ctx, "freeQuestions", {
		key: `${userId}:${today.slice(0, 7)}`,
		config: {
			kind: "fixed window",
			rate: FREE_QUESTIONS,
			period: Date.UTC(year, month, 1, 5) - start,
			start,
		},
	});
	if (!result.ok) throw new ConvexError(MONTHLY_QUESTIONS);
}
