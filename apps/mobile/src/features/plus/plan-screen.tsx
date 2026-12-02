import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { ScreenHeader } from "@/components/ui/screen-header";
import { SectionLabel } from "@/components/ui/section-label";
import { Skeleton } from "@/components/ui/skeleton";
import { CurrentPlan } from "./current-plan";
import { FeatureTable } from "./feature-table";
import { PlusSheet } from "./plus-sheet";

export function PlanScreen() {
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
