import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { api } from "@quipu/backend/convex/_generated/api";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { Stack } from "expo-router";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind, withUniwind } from "uniwind";
import { authClient } from "@/lib/auth-client";
import "../global.css";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) throw new Error("Falta EXPO_PUBLIC_CONVEX_URL");

// Swiping a movement needs the gesture root.
const GestureRoot = withUniwind(GestureHandlerRootView);

const convex = new ConvexReactClient(convexUrl, {
	expectAuth: true,
	unsavedChangesWarning: false,
});

export default function RootLayout() {
	return (
		<GestureRoot className="flex-1">
			<KeyboardProvider>
				<SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
					<ConvexBetterAuthProvider client={convex} authClient={authClient}>
						<RootStack />
					</ConvexBetterAuthProvider>
				</SafeAreaListener>
			</KeyboardProvider>
		</GestureRoot>
	);
}

/** No session → Entrar; session without a plan → Bienvenida; with a plan → tabs. */
function RootStack() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const profile = useQuery(api.profiles.myProfile, isAuthenticated ? {} : "skip");
	if (isLoading || (isAuthenticated && profile === undefined)) {
		return <View className="flex-1 bg-background" />;
	}
	// null with a token: the session was closed elsewhere while the token is still valid. That is no account, not an account without a plan.
	const hasAccount = isAuthenticated && profile != null;
	const hasPlan = Boolean(profile?.plan);
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={!hasAccount}>
				<Stack.Screen name="sign-in" />
			</Stack.Protected>
			<Stack.Protected guard={hasAccount && !hasPlan}>
				<Stack.Screen name="onboarding" />
			</Stack.Protected>
			<Stack.Protected guard={hasPlan}>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen name="write" />
			</Stack.Protected>
		</Stack>
	);
}
