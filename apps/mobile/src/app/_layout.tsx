import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexReactClient } from "convex/react";
import { SessionRoutes } from "@/features/session";
import { authClient } from "@/features/auth";
import { QueryBoundary } from "@/features/ui";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import "../global.css";

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, {
	expectAuth: true,
	unsavedChangesWarning: false,
});

export default function RootLayout() {
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<SafeAreaProvider>
				<ConvexBetterAuthProvider client={convex} authClient={authClient}>
					<StatusBar style="dark" />
					<QueryBoundary>
						<SessionRoutes />
					</QueryBoundary>
				</ConvexBetterAuthProvider>
			</SafeAreaProvider>
		</GestureHandlerRootView>
	);
}
