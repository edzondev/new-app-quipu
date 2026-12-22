import { expo } from "@better-auth/expo";
import { passkey } from "@better-auth/passkey";
import { createClient } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { Resend } from "@convex-dev/resend";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { type BetterAuthOptions, betterAuth } from "better-auth/minimal";
import { emailOTP } from "better-auth/plugins";

import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";
import authConfig from "./auth.config";
import authSchema from "./betterAuth/schema";
import { OTP_EXPIRES_IN_MINUTES, otpEmail } from "./emails/otp";

import type { DataModel } from "./_generated/dataModel";
import type { AuthFunctions, GenericCtx } from "@convex-dev/better-auth";

// App env is present at push; the betterAuth component isolate that imports this file does not see it.
const polarServer = env.POLAR_SERVER;
if (polarServer) {
	if (env.OTP_DELIVERY === "log" && polarServer === "production") {
		throw new Error("OTP_DELIVERY=log no se puede con POLAR_SERVER=production");
	}
	if (env.OTP_DELIVERY !== "log" && !env.RESEND_API_KEY) {
		throw new Error("Falta RESEND_API_KEY");
	}
}

/** Wrong tries a code takes before it stops working. */
const OTP_ATTEMPTS = 3;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Google Play's review account, only while both variables are set and the code has 6 digits. */
export function reviewerEmail() {
	const { REVIEWER_EMAIL, REVIEWER_OTP } = env;
	if (!REVIEWER_EMAIL || !REVIEWER_OTP || !/^\d{6}$/.test(REVIEWER_OTP)) return null;
	return normalizeEmail(REVIEWER_EMAIL);
}

export const isReviewerEmail = (email: string) => normalizeEmail(email) === reviewerEmail();

export const resend = new Resend(components.resend, { testMode: false });

const authFunctions: AuthFunctions = internal.auth;

export const authComponent = createClient<DataModel, typeof authSchema>(components.betterAuth, {
	authFunctions,
	local: { schema: authSchema },
	triggers: {
		user: {
			onCreate: async (ctx, user) => {
				const existing = await ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", user._id))
					.unique();
				if (existing) return;
				await ctx.db.insert("profiles", { userId: user._id });
			},
			onDelete: async (ctx, user) => {
				const profile = await ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", user._id))
					.unique();
				if (profile) await ctx.db.delete("profiles", profile._id);
			},
		},
	},
});

export const createAuthOptions = (ctx: GenericCtx<DataModel>) => {
	// Placeholder only for betterAuth component analyze (no app env there). Deploy still requires SITE_URL.
	const baseURL = env.SITE_URL ?? "http://localhost:3000";
	const rpID = env.PASSKEY_RP_ID ?? new URL(baseURL).hostname;
	return {
		baseURL,
		// quipu:// is the scheme in apps/mobile/app.json: the Expo client sends it as its origin.
		trustedOrigins: [baseURL, "quipu://"],
		database: authComponent.adapter(ctx),
		emailAndPassword: { enabled: false }, // no passwords
		disabledPaths: [
			"/email-otp/request-password-reset",
			"/forget-password/email-otp",
			"/email-otp/reset-password",
			"/email-otp/check-verification-otp",
			"/email-otp/verify-email",
		],
		hooks: {
			// Before Better Auth replaces the previous code with a new one.
			before: createAuthMiddleware(async (authCtx) => {
				if (authCtx.path !== "/email-otp/send-verification-otp") return;

				if (authCtx.request && authCtx.body?.type !== "sign-in") {
					throw new APIError("BAD_REQUEST");
				}
				if (!("runMutation" in ctx)) throw new Error("OTP solo se envía desde una acción");
				const email = normalizeEmail(String(authCtx.body?.email ?? ""));
				const { ok, limit } = await ctx.runMutation(internal.rateLimits.reserveCodeSend, { email });
				if (ok) return;
				// They asked again for a code they already have. If it still works, no other is sent and the
				// app goes on to where it is typed. Under 90 s it has not expired, and once used it is gone.
				if (limit === "90s") {
					const { internalAdapter } = authCtx.context;
					const sent = await internalAdapter.findVerificationValue(`sign-in-otp-${email}`);
					// Better Auth writes the wrong tries at the end: «hash:2».
					if (sent && !sent.value.endsWith(`:${OTP_ATTEMPTS}`))
						return authCtx.json({ success: true });
				}
				throw new APIError("TOO_MANY_REQUESTS");
			}),
		},
		plugins: [
			expo(),
			convex({ authConfig }),
			passkey({
				rpID,
				rpName: env.PASSKEY_RP_NAME ?? "Quipu",
				origin: [baseURL],
				authenticatorSelection: {
					residentKey: "preferred",
					userVerification: "preferred",
				},
			}),
			emailOTP({
				otpLength: 6,
				expiresIn: OTP_EXPIRES_IN_MINUTES * 60,
				allowedAttempts: OTP_ATTEMPTS,
				storeOTP: "hashed",
				// Undefined lets Better Auth make its random code.
				generateOTP: ({ email }) => (isReviewerEmail(email) ? env.REVIEWER_OTP : undefined),
				sendVerificationOTP: async ({ email, otp }) => {
					if (isReviewerEmail(email)) return;
					if (env.OTP_DELIVERY === "log") {
						console.log(`OTP ${email}: ${otp}`);
						return;
					}
					if (!("runMutation" in ctx)) throw new Error("OTP solo se envía desde una acción");

					const { subject, html, text } = otpEmail({
						otp,
						email,
					});
					await resend.sendEmail(ctx, { from: env.RESEND_FROM, to: email, subject, html, text });
				},
			}),
		],
	} satisfies BetterAuthOptions;
};

export const createAuth = (ctx: GenericCtx<DataModel>) => betterAuth(createAuthOptions(ctx));
export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();
