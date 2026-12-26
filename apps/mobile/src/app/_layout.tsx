import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { api } from "@quipu/backend/convex/_generated/api";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { addNetworkStateListener, useNetworkState } from "expo-network";
import { type Href, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind, useResolveClassNames, useUniwind, withUniwind } from "uniwind";
import { setDetectionPaused } from "@/features/detection";
import { AppLock } from "@/features/lock";
import { authClient, convexAuthClient } from "@/lib/auth-client";
import { report, reportUncaught } from "@/lib/report";
import { LoadError, Loading, OfflinePill } from "@/lib/ui";
import "../global.css";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) throw new Error("Falta EXPO_PUBLIC_CONVEX_URL");

// Swiping a movement needs the gesture root.
const GestureRoot = withUniwind(GestureHandlerRootView);

// React Native has no «online» event, the one that makes Convex reconnect at once.
const online = new Set<() => void>();
let reachable = true;
addNetworkStateListener(({ isInternetReachable }) => {
	if (isInternetReachable && !reachable) for (const run of online) run();
	reachable = isInternetReachable !== false;
});
Object.assign(globalThis, {
	addEventListener: (name: string, run: () => void) => name === "online" && online.add(run),
	removeEventListener: (name: string, run: () => void) => name === "online" && online.delete(run),
});

const convex = new ConvexReactClient(convexUrl, {
	expectAuth: true,
	// Without this, every start asks for the token twice.
	initialAuthTokenReuse: true,
	unsavedChangesWarning: false,
	logger: {
		logVerbose: () => undefined,
		log: console.log,
		warn: console.warn,
		// Why Convex rejected a session, or which mutation or action failed, is only said here.
		error: (...args) => {
			console.error(...args);
			const line = args.join(" ");
			// A ConvexError is an answer for the person, and the screen shows it.
			if (!line.includes("ConvexError")) report("Convex", line);
		},
	},
});

reportUncaught();

export default function RootLayout() {
	// A new provider hands the session to Convex again.
	const [attempt, setAttempt] = useState(0);
	return (
		<GestureRoot className="flex-1">
			<KeyboardProvider>
				<SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
					<ConvexBetterAuthProvider key={attempt} client={convex} authClient={convexAuthClient}>
						<RootStack onRetry={() => setAttempt(attempt + 1)} />
					</ConvexBetterAuthProvider>
					<AppLock />
				</SafeAreaListener>
			</KeyboardProvider>
		</GestureRoot>
	);
}

/** Out: no account. Terms: the version in force is not accepted. Setup: no plan yet. In: the tabs. */
type Session = "out" | "terms" | "setup" | "in";

// Where each session starts. Without it a guarded screen falls back to the first free route in
// file order (Código, for no session), not to the first screen listed here.
const START: Record<Session, Href> = {
	out: "/welcome",
	terms: "/terms",
	setup: "/onboarding",
	in: "/",
};

/**
 * Out → Bienvenida and Entrar; terms → Antes de seguir; setup → Configuración; in → the tabs and the
 * pages Ajustes opens. Each group enters with a fade. If Convex rejects a session that Better Auth has
 * open, it says so.
 */
function RootStack({ onRetry }: { onRetry: () => void }) {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const { data: account, isRefetching, refetch } = authClient.useSession();
	const rejected = !isLoading && !isAuthenticated && Boolean(account);
	// Asked as soon as there is an account: Convex holds it until the token goes, so both travel together.
	const profile = useQuery(api.profiles.myProfile, account && !rejected ? {} : "skip");
	const { isConnected, isInternetReachable } = useNetworkState();
	const [last, setLast] = useState<Session | null>(null);
	const dark = useUniwind().theme === "dark";
	// Paints the screen behind the stack's transitions with the theme's paper.
	const contentStyle = useResolveClassNames("bg-background");
	let session: Session | null;
	if (isLoading || rejected || (isAuthenticated && profile === undefined)) {
		// Better Auth asks again each time the app comes back to the front. Without an account its
		// screens stay meanwhile: the person went to their mail to read the code.
		session = last === "out" ? last : null;
	} else {
		// A null profile with a token: the session was closed elsewhere while the token is still valid.
		// That is no account, not an account without a plan.
		if (!isAuthenticated || !profile) session = "out";
		else if (!profile.termsAccepted) session = "terms";
		else session = profile.plan ? "in" : "setup";
	}
	if (session !== last) setLast(session);
	const plus = useQuery(api.plus.status, session === "in" ? {} : "skip");
	// With no one in, or without Plus, Quipu does not read the bank's notices. While it loads, nothing
	// changes.
	useEffect(() => {
		if (!session || (session === "in" && plus === undefined)) return;
		void setDetectionPaused(session !== "in" || plus === null);
	}, [session, plus]);
	// While Better Auth asks again, the session may turn out to be closed.
	if (rejected && !isRefetching) {
		return (
			<LoadError
				message="Algo salió mal. Inténtalo otra vez."
				retry={() => {
					void refetch();
					onRetry();
				}}
			/>
		);
	}
	if (!session) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<Loading />
				{isConnected === false || isInternetReachable === false ? <OfflinePill /> : null}
			</View>
		);
	}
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
				<Stack.Protected guard={session === "terms"} redirectTo={START[session]}>
					<Stack.Screen name="terms" options={{ animation: "fade" }} />
				</Stack.Protected>
				<Stack.Protected guard={session === "setup"} redirectTo={START[session]}>
					<Stack.Screen name="onboarding" options={{ animation: "fade" }} />
					<Stack.Screen name="split" />
				</Stack.Protected>
				<Stack.Protected guard={session === "in"} redirectTo={START[session]}>
					<Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
					<Stack.Screen name="envelopes" />
					<Stack.Screen name="plus" options={{ presentation: "modal" }} />
					<Stack.Screen name="bank-access" />
					<Stack.Screen name="banks" />
					<Stack.Screen name="rules" />
				</Stack.Protected>
			</Stack>
		</>
	);
}
