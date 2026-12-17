import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { api } from "@quipu/backend/convex/_generated/api";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { Stack } from "expo-router";
import { View } from "react-native";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { authClient } from "@/lib/auth-client";
import "../global.css";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) throw new Error("Falta EXPO_PUBLIC_CONVEX_URL");

const convex = new ConvexReactClient(convexUrl, {
	expectAuth: true,
	unsavedChangesWarning: false,
});

export default function RootLayout() {
	return (
		<SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
			<ConvexBetterAuthProvider client={convex} authClient={authClient}>
				<RootStack />
			</ConvexBetterAuthProvider>
		</SafeAreaListener>
	);
}

/** No session → Entrar; session without a plan → Bienvenida; with a plan → tabs. */
function RootStack() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const profile = useQuery(api.profiles.myProfile, isAuthenticated ? {} : "skip");
	if (isLoading || (isAuthenticated && profile === undefined)) {
		return <View className="flex-1 bg-background" />;
	}
	const hasPlan = Boolean(profile?.plan);
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={!isAuthenticated}>
				<Stack.Screen name="sign-in" />
			</Stack.Protected>
			<Stack.Protected guard={isAuthenticated && !hasPlan}>
				<Stack.Screen name="onboarding" />
			</Stack.Protected>
			<Stack.Protected guard={hasPlan}>
				<Stack.Screen name="(tabs)" />
			</Stack.Protected>
		</Stack>
	);
}
