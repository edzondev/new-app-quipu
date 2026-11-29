import { queryOptions, skipToken, useMutation, useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";
import Purchases, { type PurchasesPackage } from "react-native-purchases";

// The only file that talks to RevenueCat. It sells Plus through Google Play; who has Plus is
// never read from here: Convex decides it, with the state RevenueCat's webhook writes.
export const SELLS_IN_APP = Platform.OS === "android";

if (SELLS_IN_APP) {
	const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
	if (!apiKey) throw new Error("Falta EXPO_PUBLIC_REVENUECAT_ANDROID_KEY");
	Purchases.configure({ apiKey });
}

/** The plans on sale, read after logging RevenueCat in as this person, so a purchase is always theirs. */
export function useOffering(userId: string | undefined) {
	return useQuery(
		queryOptions({
			queryKey: ["purchases", "offering", userId],
			queryFn:
				SELLS_IN_APP && userId
					? async () => {
							await Purchases.logIn(userId);
							return (await Purchases.getOfferings()).current;
						}
					: skipToken,
			staleTime: Infinity,
		}),
	);
}

const isCancel = (error: unknown) =>
	typeof error === "object" && error !== null && "userCancelled" in error && !!error.userCancelled;

/** Resolves to true once Play charged, false if the person closed the payment. Any other error throws. */
export function usePurchasePackage() {
	return useMutation({
		mutationFn: async (pkg: PurchasesPackage) => {
			try {
				await Purchases.purchasePackage(pkg);
				return true;
			} catch (error) {
				if (isCancel(error)) return false;
				throw error;
			}
		},
	});
}

export function useRestorePurchases() {
	return useMutation({ mutationFn: () => Purchases.restorePurchases() });
}

/** Before signing out, so the next person's purchase is not left on this one. */
export async function logOutPurchases() {
	if (!SELLS_IN_APP) return;
	try {
		await Purchases.logOut();
	} catch {
		// It throws when RevenueCat was already anonymous: nothing to log out.
	}
}
