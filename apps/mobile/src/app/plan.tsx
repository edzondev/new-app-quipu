import { convexQuery, useConvexAction } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { isOwnPurchase, planCard } from "@quipu/backend/shared/billing";
import { queryOptions, useMutation, useSuspenseQueries } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { ScreenHeader } from "@/components/ui/screen-header";
import { SectionLabel } from "@/components/ui/section-label";
import { Skeleton } from "@/components/ui/skeleton";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { FeatureTable } from "@/features/plus/feature-table";
import { PlusSheet } from "@/features/plus/plus-sheet";
import { SUBSCRIPTIONS_URL } from "@/features/settings/links";
import { useSingleFlight } from "@/lib/use-single-flight";

// Where Polar's portal sends the person back when they close it: the web's Tu plan, not the app.
const PORTAL_RETURN = "/settings/subscription";

/** Google Play's page for this app's subscription; with no sku, the list of all of them. */
function storeUrl(sku: string | null) {
	const packageName = Constants.expoConfig?.android?.package;
	return sku && packageName
		? `${SUBSCRIPTIONS_URL}?sku=${encodeURIComponent(sku)}&package=${packageName}`
		: SUBSCRIPTIONS_URL;
}

/** K2: the plan and its one action. Quipu never changes a plan itself, it only opens where it is done. */
function CurrentPlan({ onPlans }: { onPlans: () => void }) {
	const today = useLimaDate();
	const [{ data: status }] = useSuspenseQueries({
		queries: [queryOptions(convexQuery(api.billing.status, {}))],
	});
	const portalUrl = useConvexAction(api.billing.openPortal);
	const portal = useMutation({
		mutationFn: async () => {
			const { url } = await portalUrl({ returnTo: PORTAL_RETURN });
			await Linking.openURL(url);
		},
	});
	const openPortal = useSingleFlight(portal.mutateAsync);
	// Null only when signed out, and then the guard in _layout.tsx leaves this screen.
	if (!status) return null;
	const card = planCard(status, today, "android");
	const action = card.action;

	return (
		<View className="mt-5 rounded-[22px] bg-muted px-5 py-4">
			<Text className="text-xs text-muted-foreground">Tu plan actual</Text>
			<Text className="mt-1 text-2xl font-semibold text-foreground">{card.title}</Text>
			{card.line ? <Text className="mt-1 text-sm text-muted-foreground">{card.line}</Text> : null}
			{action ? (
				<View className="mt-4">
					<Button
						label={action.label}
						disabled={portal.isPending}
						onPress={() => {
							if (action.to === "plans") onPlans();
							else if (action.to === "portal") void openPortal(undefined);
							else void Linking.openURL(storeUrl(isOwnPurchase(status) ? status.sku : null));
						}}
					/>
					{portal.isError ? (
						<Text className="mt-2 text-xs text-warning-foreground" accessibilityRole="alert">
							No se pudo abrir. Intenta de nuevo.
						</Text>
					) : null}
				</View>
			) : null}
		</View>
	);
}

export default function PlanScreen() {
	const insets = useSafeAreaInsets();
	const [plansOpen, setPlansOpen] = useState(false);

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				contentContainerClassName="px-6"
				contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}
			>
				<ScreenHeader title="Ajustes" />
				<View className="mt-4">
					<SectionLabel>Suscripción</SectionLabel>
				</View>
				<Text className="mt-1 text-3xl font-semibold text-foreground">Tu plan</Text>

				<LoadBoundary
					message="No pudimos cargar tu plan."
					fallback={<Skeleton className="mt-5 h-36 rounded-[22px]" />}
				>
					<CurrentPlan onPlans={() => setPlansOpen(true)} />
				</LoadBoundary>

				<Text className="mt-7 mb-3 text-[15px] font-semibold text-foreground">
					Gratis y Quipu Plus
				</Text>
				<FeatureTable heading="Funciones" />
				<Text className="mt-3 text-xs text-muted-foreground">El resto de Quipu sigue gratis.</Text>
			</ScrollView>
			<PlusSheet isPresented={plansOpen} onDismiss={() => setPlansOpen(false)} />
		</View>
	);
}
