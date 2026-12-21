import { DAY, HOUR, MINUTE, RateLimiter, SECOND } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";
import { DAILY_LIMIT, MONTHLY_QUESTIONS } from "../shared/messages";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";

const TOO_FAST = "Vas muy rápido. Espera un momento.";

// `start: 5 * HOUR` makes the day start at midnight in Lima (UTC−5). Without it, it starts at a random hour.
const limiter = new RateLimiter(components.rateLimiter, {
	codeEvery90s: { kind: "token bucket", rate: 1, period: 90 * SECOND, capacity: 1 },
	codesPerHour: { kind: "fixed window", rate: 6, period: HOUR },
	// One connection must not use up the hour of everyone. The web server's requests share a connection.
	codesPerHourByIp: { kind: "fixed window", rate: 30, period: HOUR },
	allCodesPerHour: { kind: "fixed window", rate: 100, period: HOUR },
	allCodesPerDay: { kind: "fixed window", rate: 500, period: DAY, start: 5 * HOUR },

	// For everyone together: whoever reports may have no session. It bounds what a stranger can write.
	clientErrors: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },

	writes: { kind: "token bucket", rate: 60, period: MINUTE, capacity: 60 },

	aiPerMinute: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 20 },
	aiPerDay: { kind: "fixed window", rate: 300, period: DAY, start: 5 * HOUR },
});

type CodeLimit =
	| "codeEvery90s"
	| "codesPerHour"
	| "codesPerHourByIp"
	| "allCodesPerHour"
	| "allCodesPerDay";

/** Whether one more code fits. A rejected request counts for nothing: every limit is checked first. */
export const reserveCodeSend = internalMutation({
	args: { email: v.string(), sendsEmail: v.boolean() },
	returns: v.boolean(),
	handler: async (ctx, { email, sendsEmail }) => {
		const limits: { name: CodeLimit; key?: string }[] = [
			{ name: "codeEvery90s", key: email },
			{ name: "codesPerHour", key: email },
		];
		if (sendsEmail) {
			const { ip } = await ctx.meta.getRequestMetadata();
			// An IPv6 connection owns every address that shares its first 4 groups.
			if (ip) limits.push({ name: "codesPerHourByIp", key: ip.split(":", 4).join(":") });
			limits.push({ name: "allCodesPerHour" }, { name: "allCodesPerDay" });
		}
		for (const { name, key } of limits) {
			if (!(await limiter.check(ctx, name, { key })).ok) return false;
		}
		for (const { name, key } of limits) await limiter.limit(ctx, name, { key });
		if (sendsEmail) {
			await warnIfRunningOut(ctx, "allCodesPerHour");
			await warnIfRunningOut(ctx, "allCodesPerDay");
		}
		return true;
	},
});

/** One line in the logs at 80 % of a limit for everyone, and another when it is full. */
async function warnIfRunningOut(ctx: MutationCtx, name: "allCodesPerHour" | "allCodesPerDay") {
	const { value: left, config } = await limiter.getValue(ctx, name);
	if (left === 0 || left === config.rate * 0.2) {
		console.error(`Códigos · ${name} · ${config.rate - left} de ${config.rate}`);
	}
}

export async function limitWrites(ctx: MutationCtx, userId: string, count = 1) {
	const result = await limiter.limit(ctx, "writes", { key: userId, count });
	if (!result.ok) throw new ConvexError(TOO_FAST);
}

/** Whether one more error of the app fits in the logs. */
export async function acceptClientError(ctx: MutationCtx) {
	return (await limiter.limit(ctx, "clientErrors")).ok;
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
