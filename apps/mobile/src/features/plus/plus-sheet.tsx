import {
	annualSavings,
	type Interval,
	monthlyEquivalent,
	planCard,
} from "@quipu/backend/shared/billing";
import { formatCents } from "@quipu/backend/shared/budget";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { PressableScale } from "@/components/ui/pressable-scale";
import { FeatureTable } from "./feature-table";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { useSingleFlight } from "@/lib/use-single-flight";
import { canBuy, FEATURE_OFFERS, type PlusFeature, storePrice, usePlus } from "./plus";
import { useOffering, usePurchasePackage, useRestorePurchases } from "./purchases";

function OfferView({
	feature,
	onPlans,
	onClose,
}: {
	feature: PlusFeature;
	onPlans: () => void;
	onClose: () => void;
}) {
	const offer = FEATURE_OFFERS[feature];

	return (
		<View testID="plus-offer">
			<View className="self-start rounded-full bg-primary/10 px-2.5 py-1">
				<Text className="text-xs font-semibold text-primary">Plus</Text>
			</View>
			<Text className="mt-3 text-3xl font-semibold text-foreground">{offer.title}</Text>
			<Text className="mt-2 text-sm text-muted-foreground">{offer.subtitle}</Text>
			<View className="mt-5 gap-3.5">
				{offer.points.map((point) => (
					<View key={point.title}>
						<Text className="text-[14.5px] font-semibold text-foreground">{point.title}</Text>
						<Text className="mt-0.5 text-[13px] text-muted-foreground">{point.detail}</Text>
					</View>
				))}
			</View>
			<View className="mt-6 gap-2">
				<Button label="Suscribirme" onPress={onPlans} />
				<Button label="Ahora no" variant="secondary" onPress={onClose} />
			</View>
		</View>
	);
}

const LABEL: Record<Interval, string> = { year: "Anual", month: "Mensual" };
const PER: Record<Interval, string> = { year: "al año", month: "al mes" };
const CHARGE: Record<Interval, string> = {
	year: "Cobro anual. Renovación automática.",
	month: "Cobro mensual. Renovación automática.",
};

function PlanOption({
	interval,
	price,
	savedCents,
	selected,
	onPress,
}: {
	interval: Interval;
	price: ReturnType<typeof storePrice>;
	savedCents: number | null;
	selected: boolean;
	onPress: () => void;
}) {
	return (
		<PressableScale
			scale={0.985}
			accessibilityRole="radio"
			accessibilityState={{ selected }}
			onPress={() => {
				if (selected) return;
				void Haptics.selectionAsync();
				onPress();
			}}
			className={`min-h-16 flex-row items-center justify-between gap-3 rounded-2xl px-4 py-3 ${selected ? "border-2 border-foreground" : "border border-input"}`}
		>
			<View className="min-w-0 flex-1">
				<View className="flex-row flex-wrap items-center gap-2">
					<Text className="text-[15px] font-semibold text-foreground">{LABEL[interval]}</Text>
					{savedCents === null ? null : (
						<Text className="text-xs font-semibold text-envelope-savings">
							Ahorras S/ {formatCents(savedCents)}
						</Text>
					)}
				</View>
				{interval === "year" && price?.cents != null ? (
					<Text className="text-xs text-muted-foreground">
						Equivale a S/ {formatCents(monthlyEquivalent(price.cents))} al mes.
					</Text>
				) : null}
			</View>
			<Text className="shrink-0 font-mono text-[15px] text-foreground">
				{price === null ? "Precio por confirmar" : `${price.label} ${PER[interval]}`}
			</Text>
		</PressableScale>
	);
}

// The webhook usually confirms within seconds; past this the sheet offers to restore.
const CONFIRM_WAIT_MS = 30_000;

type Phase = "plans" | "activating" | "late";

function PlansView({ highlight, onClose }: { highlight?: PlusFeature; onClose: () => void }) {
	const { hasPlus, status, userId } = usePlus();
	const today = useLimaDate();
	const offering = useOffering(userId);
	const purchase = usePurchasePackage();
	const restore = useRestorePurchases();
	const [interval, setInterval] = useState<Interval>("year");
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
	const pkg = status ? packages[interval] : undefined;

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Quipu Plus</Text>
			<Text className="mt-1 text-sm text-muted-foreground">Elige cómo pagar.</Text>

			<View className="mt-4 gap-2.5" accessibilityRole="radiogroup">
				<PlanOption
					interval="year"
					price={prices.year}
					savedCents={saved}
					selected={interval === "year"}
					onPress={() => setInterval("year")}
				/>
				<PlanOption
					interval="month"
					price={prices.month}
					savedCents={null}
					selected={interval === "month"}
					onPress={() => setInterval("month")}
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
				{prices[interval] === null ? "El pago aún no está disponible." : CHARGE[interval]}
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

// The sheet unmounts its content when it closes, so each opening starts from the first view.
// Another sheet can show it in place of its own content (the goal form), so two sheets never stack.
export function PlusContent({
	feature,
	onClose,
}: {
	feature: PlusFeature | null;
	onClose: () => void;
}) {
	const [plans, setPlans] = useState(feature === null);

	if (plans || feature === null) {
		return <PlansView highlight={feature ?? undefined} onClose={onClose} />;
	}
	return <OfferView feature={feature} onPlans={() => setPlans(true)} onClose={onClose} />;
}

export function PlusSheet({
	isPresented,
	onDismiss,
	feature = null,
}: {
	isPresented: boolean;
	onDismiss: () => void;
	feature?: PlusFeature | null;
}) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<PlusContent feature={feature} onClose={onDismiss} />
		</BottomSheet>
	);
}
