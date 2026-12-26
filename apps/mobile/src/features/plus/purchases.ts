// The only file that talks to RevenueCat. It sells Plus through Google Play; who has Plus is never
// read from here: Convex decides it, with what RevenueCat's webhook writes.
import { Platform } from "react-native";
import Purchases, {
	isPurchasesError,
	PURCHASES_ERROR_CODE,
	type PurchasesPackage,
} from "react-native-purchases";

/** Only the Android app sells Plus, with Google Play Billing. */
export const SELLS_PLUS = Platform.OS === "android";

const PLUS_ENTITLEMENT = "quipu_plus";
let configured = false;

/** RevenueCat as this person, so a purchase is always theirs: their id is what the webhook names. */
async function as(userId: string) {
	if (!configured) {
		// The Test Store key for now («test_…»): RevenueCat refuses it in a release build.
		const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
		if (!apiKey) throw new Error("Falta EXPO_PUBLIC_REVENUECAT_ANDROID_KEY");
		Purchases.configure({ apiKey, appUserID: userId });
		configured = true;
	}
	await Purchases.logIn(userId);
}

export type Plans = { yearly: PurchasesPackage | null; monthly: PurchasesPackage | null };

/** The yearly and monthly plans of the current offering, with Google Play's prices. Throws without any. */
export async function loadPlans(userId: string): Promise<Plans> {
	await as(userId);
	const offering = (await Purchases.getOfferings()).current;
	if (!offering?.annual && !offering?.monthly) throw new Error("RevenueCat no tiene planes");
	return { yearly: offering.annual, monthly: offering.monthly };
}

/** `owned`: this Google account already pays Plus, maybe from another Quipu account. */
export type Bought = "bought" | "cancelled" | "pending" | "owned";

/**
 * Opens Google Play's payment. Any error other than closing it, a pending payment or a Plus the
 * Google account already has throws.
 */
export async function buy(userId: string, plan: PurchasesPackage): Promise<Bought> {
	await as(userId);
	try {
		await Purchases.purchasePackage(plan);
		return "bought";
	} catch (error) {
		if (!isPurchasesError(error)) throw error;
		if (error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return "cancelled";
		if (error.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return "pending";
		if (error.code === PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) return "owned";
		throw error;
	}
}

/** Whether Google Play has a Plus purchase for this account. The server still decides. */
export async function restore(userId: string) {
	await as(userId);
	const info = await Purchases.restorePurchases();
	return PLUS_ENTITLEMENT in info.entitlements.active;
}
