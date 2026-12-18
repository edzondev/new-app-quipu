import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { api } from "@quipu/backend/convex/_generated/api";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { type Href, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind, useResolveClassNames, useUniwind, withUniwind } from "uniwind";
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

/** Out: no account. Setup: an account without a plan. In: the tabs. */
type Session = "out" | "setup" | "in";

// Where each session starts. Without it a guarded screen falls back to the first free route in
// file order (Código, for no session), not to the first screen listed here.
const START: Record<Session, Href> = { out: "/welcome", setup: "/onboarding", in: "/" };

/**
 * Out → Bienvenida and Entrar; setup → Configuración; in → the tabs and the pages Ajustes opens. Each
 * group enters with a fade.
 */
function RootStack() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const profile = useQuery(api.profiles.myProfile, isAuthenticated ? {} : "skip");
	const dark = useUniwind().theme === "dark";
	// Paints the screen behind the stack's transitions with the theme's paper.
	const contentStyle = useResolveClassNames("bg-background");
	if (isLoading || (isAuthenticated && profile === undefined)) {
		return <View className="flex-1 bg-background" />;
	}
	// A null profile with a token: the session was closed elsewhere while the token is still valid. That
	// is no account, not an account without a plan.
	const session: Session = !isAuthenticated || !profile ? "out" : profile.plan ? "in" : "setup";
	return (
		<>
			<StatusBar style={dark ? "light" : "dark"} />
			<Stack screenOptions={{ headerShown: false, contentStyle }}>
				<Stack.Protected guard={session === "out"} redirectTo={START[session]}>
					<Stack.Screen name="welcome" options={{ animation: "fade" }} />
					<Stack.Screen name="sign-up" />
					<Stack.Screen name="code" />
					<Stack.Screen name="sign-in" />
				</Stack.Protected>
				<Stack.Protected guard={session === "setup"} redirectTo={START[session]}>
					<Stack.Screen name="onboarding" options={{ animation: "fade" }} />
					<Stack.Screen name="split" />
				</Stack.Protected>
				<Stack.Protected guard={session === "in"} redirectTo={START[session]}>
					<Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
					<Stack.Screen name="envelopes" />
					<Stack.Screen name="alerts" />
					<Stack.Screen name="plus" options={{ animation: "slide_from_bottom" }} />
					<Stack.Screen name="bank" />
					<Stack.Screen name="bank-apps" />
				</Stack.Protected>
			</Stack>
		</>
	);
}
