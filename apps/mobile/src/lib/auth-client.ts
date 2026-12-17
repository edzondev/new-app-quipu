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
