import polarTest from "@convex-dev/polar/test";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import resendTest from "@convex-dev/resend/test";
import { convexTest } from "convex-test";
import { expect, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import type { Subscription } from "@convex-dev/polar";
import authSchema from "../convex/betterAuth/schema";
import schema from "../convex/schema";

export const DAY = 24 * 60 * 60 * 1000;
export const START = "2026-10-20T17:00:00.000Z";
export const TODAY = "2026-10-20";

const modules = import.meta.glob("../convex/**/*.ts");
const componentModules = import.meta.glob("../convex/betterAuth/**/*.ts");

export function harness() {
	const t = convexTest(schema, modules);
	t.registerComponent("betterAuth", authSchema, componentModules);
	polarTest.register(t);
	resendTest.register(t);
	rateLimiterTest.register(t);
	return t;
}

export type Harness = ReturnType<typeof harness>;

export function post(t: Harness, path: string, body: object) {
	return t.fetch(`/api/auth${path}`, {
		method: "POST",
		headers: { "content-type": "application/json", origin: "http://localhost:3000" },
		body: JSON.stringify(body),
	});
}

/** Runs `send` with the code going to the log, and returns the code that was sent to `email`. */
export async function captureOtp(email: string, send: () => Promise<unknown>) {
	const lines: string[] = [];
	const log = console.log;
	console.log = (...args: unknown[]) => lines.push(args.map(String).join(" "));
	try {
		await send();
	} finally {
		console.log = log;
	}
	return lines.find((l) => l.startsWith(`OTP ${email}: `))?.slice(`OTP ${email}: `.length);
}

export async function sendCode(t: Harness, email: string) {
	return await captureOtp(email, async () => {
		const sent = await post(t, "/email-otp/send-verification-otp", { email, type: "sign-in" });
		expect(sent.ok, await sent.clone().text()).toBe(true);
	});
}

async function login(t: Harness, email: string, name: string) {
	const otp = await sendCode(t, email);
	const res = await post(t, "/sign-in/email-otp", { email, otp, name });
	expect(res.status, await res.clone().text()).toBe(200);
	const user = await t.query(components.betterAuth.adapter.findOne, {
		model: "user",
		where: [{ field: "email", value: email }],
	});
	const session = await t.query(components.betterAuth.adapter.findOne, {
		model: "session",
		where: [{ field: "userId", value: user._id }],
	});
	return { user, session };
}

export async function signIn(t: Harness, email: string, name: string) {
	const { user, session } = await login(t, email, name);
	return t.withIdentity({ subject: user._id, sessionId: session._id });
}

export async function signUp(t: Harness, email: string, name: string) {
	const { user } = await login(t, email, name);
	// Stretch the 7-day session so tests can jump weeks ahead.
	await t.mutation(components.betterAuth.adapter.updateOne, {
		input: {
			model: "session",
			where: [{ field: "userId", value: user._id }],
			update: { expiresAt: Date.UTC(2028, 0, 1) },
		},
	});
	const session = await t.query(components.betterAuth.adapter.findOne, {
		model: "session",
		where: [{ field: "userId", value: user._id }],
	});
	return { as: t.withIdentity({ subject: user._id, sessionId: session._id }), userId: user._id };
}

export const monthly15 = {
	cadence: "monthly" as const,
	cycleStartDay: 15,
	todayCents: 50_000,
	incomeCents: 150_000,
	split: { needs: 60, wants: 20, savings: 20 },
};

/** A person who finished Primeros pasos, on Gratis, under the fake clock. */
export async function onboardUser(t: Harness, email: string, name: string) {
	vi.useFakeTimers({ now: new Date(START) });
	const user = await signUp(t, email, name);
	await user.as.mutation(api.profiles.completeOnboarding, { ...monthly15, name });
	return user;
}

const subscriptionBase: Subscription = {
	id: "sub_test",
	customerId: "cus_test",
	createdAt: START,
	modifiedAt: START,
	productId: "prod_plus_monthly",
	checkoutId: null,
	amount: 1490,
	currency: "pen",
	recurringInterval: "month",
	status: "active",
	currentPeriodStart: START,
	currentPeriodEnd: new Date(Date.parse(START) + 30 * DAY).toISOString(),
	cancelAtPeriodEnd: false,
	startedAt: START,
	endedAt: null,
	metadata: {},
};

/** Links the person to a Polar customer, stores a subscription, as the webhook does. */
export async function subscribe(t: Harness, userId: string, over: Partial<Subscription> = {}) {
	await t.mutation(components.polar.lib.insertCustomer, { id: `cus_${userId}`, userId });
	await t.mutation(components.polar.lib.updateSubscription, {
		subscription: {
			...subscriptionBase,
			id: `sub_${userId}`,
			customerId: `cus_${userId}`,
			...over,
		},
	});
}
