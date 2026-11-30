import { Alert } from "react-native";
import { logOutPurchases } from "@/features/plus/purchases";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";

// The Expo plugin empties the session before sending the request, so the guard in _layout.tsx moves
// to sign-in by itself. Better Auth's refetch after it would mark that empty session as pending:
// Convex reports isLoading again and _layout.tsx swaps sign-in for the loader and back.
const endSession = () => authClient.signOut({ fetchOptions: { disableSignal: true } });

export async function signOut() {
	try {
		await logOutPurchases();
		const { error } = await endSession();
		if (error) throw error;
	} catch {
		// RevenueCat may be logged out already: the next Plus sheet must log it in again.
		queryClient.removeQueries({ queryKey: ["purchases"] });
		Alert.alert("No pudimos cerrar tu sesión. Intenta de nuevo.");
	}
}

/**
 * After confirming a deletion the server has already ended every session, so the sign-out request
 * may fail: it changes nothing, because the client forgets its session before sending it.
 * The query cache goes with the session, in _layout.tsx.
 */
export async function finishDeletionSignOut() {
	await logOutPurchases();
	await endSession().catch(() => undefined);
}
