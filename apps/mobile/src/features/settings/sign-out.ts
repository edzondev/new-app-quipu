import { Alert } from "react-native";
import { logOutPurchases } from "@/features/plus/purchases";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/lib/query-client";

// The session change moves the guard in _layout.tsx to sign-in by itself.
export async function signOut() {
	try {
		await logOutPurchases();
		const { error } = await authClient.signOut();
		if (error) throw error;
	} catch {
		// RevenueCat may be logged out already: the next Plus sheet must log it in again.
		queryClient.removeQueries({ queryKey: ["purchases"] });
		Alert.alert("No pudimos cerrar tu sesión. Intenta de nuevo.");
	}
}
