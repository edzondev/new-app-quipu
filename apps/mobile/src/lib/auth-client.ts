import { expoClient } from "@better-auth/expo/client";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { isOffline } from "./form";
import { report } from "./report";

const baseURL = process.env.EXPO_PUBLIC_CONVEX_SITE_URL;
if (!baseURL) throw new Error("Falta EXPO_PUBLIC_CONVEX_SITE_URL");

export const authClient = createAuthClient({
	baseURL,
	plugins: [
		expoClient({ scheme: "quipu", storagePrefix: "quipu", storage: SecureStore }),
		convexClient(),
		emailOTPClient(),
	],
});

// One flow for everyone: asking for a code creates nothing; the account is made when the code is verified.
export function sendSignInCode(email: string) {
	return authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
}

const TOKEN_RETRY_MS = 2_000;
const TOKEN_TRIES = 10;

/**
 * The client for Convex. Convex takes no token as a closed session and leaves the screen, so a failure
 * is tried again for about 20 s, and for as long as the phone is offline. Then it gives none, and the
 * root layout says so. Only a 401 closes the session at once.
 */
export const convexAuthClient = {
	useSession: authClient.useSession,
	getSession: authClient.getSession,
	convex: {
		async token(options?: Parameters<typeof authClient.convex.token>[0]) {
			for (let tries = 1; ; tries++) {
				// The call rejects instead of answering when it does not get through.
				const result = await authClient.convex
					.token(options)
					.catch((error: unknown) => ({ data: null, error }));
				if (result.data) return result;
				if (isClosed(result.error)) {
					// Closed elsewhere: Better Auth has to ask for the session again.
					authClient.$store.notify("$sessionSignal");
					return result;
				}
				if (tries === 1) report("token", result.error);
				if (tries >= TOKEN_TRIES && !(await isOffline())) return { data: null };
				await new Promise((resolve) => setTimeout(resolve, TOKEN_RETRY_MS));
			}
		},
	},
};

function isClosed(error: unknown) {
	return typeof error === "object" && error !== null && "status" in error && error.status === 401;
}
