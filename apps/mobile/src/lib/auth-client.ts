import { expoClient } from "@better-auth/expo/client";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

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

/**
 * The client for Convex. Convex takes no token as a closed session, and a call that does not get
 * through gives none either. So this one asks until the server answers: only a 401 closes it.
 */
export const convexAuthClient = {
	useSession: authClient.useSession,
	getSession: authClient.getSession,
	convex: {
		async token(options?: Parameters<typeof authClient.convex.token>[0]) {
			for (;;) {
				try {
					const result = await authClient.convex.token(options);
					if (result.data || result.error.status === 401) return result;
				} catch {
					// The call rejected instead of answering (no network).
				}
				await new Promise((resolve) => setTimeout(resolve, TOKEN_RETRY_MS));
			}
		},
	},
};
