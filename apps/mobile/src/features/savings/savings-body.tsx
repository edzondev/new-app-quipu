import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { wholeSoles } from "@quipu/backend/shared/budget";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { Space } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { FundCard } from "./fund-card";
import { GoalsSection } from "./goals-section";
import { type Goal, goalNeedsPlus } from "./savings";
import { type SavingsPanel, SavingsSheet } from "./savings-sheet";
import { useSavingsData } from "./use-savings-data";

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<View className="flex-1">
			<Text className="text-xs text-muted-foreground">{label}</Text>
			<Text className="mt-0.5 font-mono text-sm text-foreground">{value}</Text>
		</View>
	);
}

export function SavingsBody({ space, today }: { space: Space; today: string }) {
	const insets = useSafeAreaInsets();
	const [panel, setPanel] = useState<SavingsPanel | null>(null);
	// Without Plus, Nuestro espacio is read-only: every write opens the offer instead, like the web.
	const { readOnly } = useSpace();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const { fund, goals, home } = useSavingsData(space, today);
	// The sheet looks its goal up in the live list: gone (deleted elsewhere), it has nothing to show.
	const goalId = panel && "goalId" in panel ? panel.goalId : null;
	const goal = goalId === null ? null : (goals.find((item) => item.id === goalId) ?? null);
	// While it slides away the sheet shows nothing: a goal that is gone must not turn into the fund.
	const shown = panel && (goalId === null || goal !== null) ? panel : null;
	const savedCents = goals.reduce((sum, item) => sum + item.savedCents, fund.fundCents);

	function open(next: SavingsPanel) {
		if (readOnly) router.push("/plus?feature=space");
		else setPanel(next);
	}

	/** G4 without `id`, G4e with it. goalNeedsPlus is never true in Nuestro espacio, so its offer comes next. */
	function openGoal(id?: Goal["id"]) {
		if (!id && goalNeedsPlus({ space, goalCount: goals.length, hasPlus: profile?.hasPlus }))
			setPanel({ kind: "plus" });
		else if (readOnly) router.push("/plus?feature=space");
		else router.push({ pathname: "/goal", params: id ? { space, edit: id } : { space } });
	}

	return (
		<>
			<ScrollView
				className="flex-1"
				contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}
			>
				<View className="mt-3 flex-row gap-2.5">
					<Stat
						label="Planeado este ciclo"
						value={`S/ ${wholeSoles(home.assigned.savingsCents)} · S/ ${wholeSoles(home.savingsCents)} apartados`}
					/>
					<Stat label="Ya guardado · Fondo + metas" value={`S/ ${wholeSoles(savedCents)}`} />
				</View>
				<FundCard
					fund={fund}
					onContribute={() => open({ kind: "contribute", goalId: null })}
					onWithdraw={() => open({ kind: "withdraw" })}
					onEditGoal={() => open({ kind: "fundGoal" })}
				/>
				<GoalsSection
					goals={goals}
					onNewGoal={() => openGoal()}
					onContribute={(id) => open({ kind: "contribute", goalId: id })}
					onEdit={openGoal}
				/>
			</ScrollView>
			<BottomSheet isPresented={shown !== null} onDismiss={() => setPanel(null)}>
				{shown ? (
					<SavingsSheet
						key={`${shown.kind}-${goalId}`}
						space={space}
						panel={shown}
						goal={goal}
						fund={fund}
						savingsCents={home.savingsCents}
						// An answer that comes after this sheet closed must not close the next one.
						onDone={() => setPanel((current) => (current === shown ? null : current))}
					/>
				) : null}
			</BottomSheet>
		</>
	);
}
