import { annualSavings, type Interval, planCard } from "@quipu/backend/shared/billing";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";
import { Button } from "@/components/ui/button";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSingleFlight } from "@/lib/use-single-flight";
import { FeatureTable } from "./feature-table";
import { PlanOption } from "./plan-option";
import { canBuy, type PlusFeature, storePrice } from "./plus";
import { useOffering, usePurchasePackage, useRestorePurchases } from "./purchases";
import { usePlus } from "./use-plus";

const CHARGE: Record<Interval, string> = {
	year: "Cobro anual. Renovación automática.",
	month: "Cobro mensual. Renovación automática.",
};

// The webhook usually confirms within seconds; past this the sheet offers to restore.
const CONFIRM_WAIT_MS = 30_000;

type Phase = "plans" | "activating" | "late";

export function PlansView({
	highlight,
	onClose,
}: {
	highlight?: PlusFeature;
	onClose: () => void;
}) {
	const { hasPlus, status, userId } = usePlus();
	const today = useLimaDate();
	const offering = useOffering(userId);
	const purchase = usePurchasePackage();
	const restore = useRestorePurchases();
	const [billing, setBilling] = useState<Interval>("year");
	const [phase, setPhase] = useState<Phase>("plans");
	const buy = useSingleFlight((pkg: PurchasesPackage) =>
		purchase.mutateAsync(pkg).then((bought) => setPhase(bought ? "activating" : "plans")),
	);
	const restoreAgain = useSingleFlight(() =>
		restore.mutateAsync().then(() => setPhase("activating")),
	);

	// Plus shows only once Convex has it, pushed by the websocket when the webhook lands.
	useEffect(() => {
		if (phase !== "plans" && hasPlus) onClose();
	}, [phase, hasPlus, onClose]);

	// Waiting has no event to end it: a timer moves it to the restore offer.
	useEffect(() => {
		if (phase !== "activating") return;
		const timer = setTimeout(() => setPhase("late"), CONFIRM_WAIT_MS);
		return () => clearTimeout(timer);
	}, [phase]);

	if (phase !== "plans") {
		return (
			<View>
				<Text className="text-3xl font-semibold text-foreground">Quipu Plus</Text>
				<Text className="mt-2 text-sm text-muted-foreground">Activando tu Plus…</Text>
				{phase === "late" ? (
					<View className="mt-6 gap-2">
						<Button
							label="Restaurar compras"
							disabled={restore.isPending}
							onPress={() => void restoreAgain(undefined)}
						/>
						<Button label="Cerrar" variant="secondary" onPress={onClose} />
					</View>
				) : null}
			</View>
		);
	}

	// Plus of any kind already: say where it comes from instead of selling a second one.
	if (status && !canBuy(status)) {
		const { title, line } = planCard(status, today, "android");
		return (
			<View>
				<Text className="text-3xl font-semibold text-foreground">{title}</Text>
				{line ? <Text className="mt-2 text-sm text-muted-foreground">{line}</Text> : null}
			</View>
		);
	}

	const packages = { year: offering.data?.annual, month: offering.data?.monthly };
	const prices = {
		year: storePrice(packages.year?.product),
		month: storePrice(packages.month?.product),
	};
	const saved = annualSavings({
		year: prices.year?.cents ?? null,
		month: prices.month?.cents ?? null,
	});
	const pkg = status ? packages[billing] : undefined;

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Quipu Plus</Text>
			<Text className="mt-1 text-sm text-muted-foreground">Elige cómo pagar.</Text>

			<View className="mt-4 gap-2.5" accessibilityRole="radiogroup">
				<PlanOption
					interval="year"
					price={prices.year}
					savedCents={saved}
					selected={billing === "year"}
					onPress={() => setBilling("year")}
				/>
				<PlanOption
					interval="month"
					price={prices.month}
					savedCents={null}
					selected={billing === "month"}
					onPress={() => setBilling("month")}
				/>
			</View>

			<View className="mt-4">
				<Button
					label={purchase.isPending ? "Abriendo pago…" : "Continuar"}
					disabled={!pkg || purchase.isPending}
					onPress={() => {
						if (pkg) void buy(pkg);
					}}
				/>
			</View>
			{purchase.isError ? (
				<Text
					className="mt-2 text-center text-xs text-warning-foreground"
					accessibilityRole="alert"
				>
					No pudimos abrir el pago. Intenta de nuevo.
				</Text>
			) : null}
			<Text className="mt-2 text-center text-xs text-muted-foreground">
				{prices[billing] === null ? "El pago aún no está disponible." : CHARGE[billing]}
			</Text>
			<Text className="mt-1 text-center text-xs text-muted-foreground">
				Pago seguro · Cancela cuando quieras.
			</Text>

			<Text className="mt-5 text-[15px] font-semibold text-foreground">Lo que suma Plus</Text>
			<Text className="mt-0.5 mb-3 text-xs text-muted-foreground">
				Todo lo de Gratis, más estas funciones.
			</Text>
			<FeatureTable heading="Incluye" highlight={highlight} />
			<Text className="mt-3 text-xs text-muted-foreground">El resto de Quipu sigue gratis.</Text>
		</View>
	);
}
