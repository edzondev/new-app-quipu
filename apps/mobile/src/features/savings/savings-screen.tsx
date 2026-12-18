import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import type { ErrorBoundaryProps } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Plus } from "reicon-react-native/icons/Plus";
import { withUniwind } from "uniwind";
import { RegisterDock } from "@/features/register";
import {
	AmountText,
	Chevron,
	Eyebrow,
	LoadError,
	money,
	RowDetail,
	RowValue,
	ScreenTitle,
} from "@/lib/ui";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { type Goal, GoalBar, GoalSheet } from "./goal-sheet";
import { GoalScreen } from "./goal-screen";

const PlusIcon = withUniwind(Plus);

/** Y: Ahorro general, the goals with how far they are, and «Nueva meta». Touch a goal to open it. */
export function SavingsScreen() {
	// Aportar needs the open cycle, and no other tab may have opened it yet.
	useOpenCycle();
	const list = useQuery(api.goals.list);
	const add = useMutation(api.goals.add);
	const [creating, setCreating] = useState(false);
	const [selected, setSelected] = useState<{ goal: Goal; key: number } | null>(null);
	const [open, setOpen] = useState(false);
	// The live goal, so Ahorrado follows a contribution; once deleted, the last one lets the sheet close.
	const shown =
		selected && (list?.goals.find((goal) => goal.id === selected.goal.id) ?? selected.goal);

	function select(goal: Goal) {
		// A new key starts the sheet fresh; keeping the last one lets it close with its content.
		setSelected({ goal, key: (selected?.key ?? 0) + 1 });
		setOpen(true);
	}

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pb-28">
				<ScreenTitle>Ahorros</ScreenTitle>
				{list ? (
					<>
						<View className="mt-2 mb-1.5">
							<Eyebrow>Ahorro general</Eyebrow>
						</View>
						<AmountText cents={list.freeCents} size="hero" />
						<View className="mt-6.5 mb-1">
							<Eyebrow>Metas</Eyebrow>
						</View>
						{list.goals.map((goal) => (
							<Pressable
								key={goal.id}
								className="gap-2 pt-3 pb-2.5 active:bg-press"
								onPress={() => select(goal)}
							>
								<View className="flex-row items-center justify-between gap-3">
									<Text
										className="min-w-0 flex-1 font-sans text-[15px] text-foreground"
										numberOfLines={1}
									>
										{goal.name}
									</Text>
									<View className="flex-row items-center gap-1">
										<RowValue>{money(goal.savedCents)}</RowValue>
										<Chevron />
									</View>
								</View>
								<GoalBar savedCents={goal.savedCents} targetCents={goal.targetCents} size="row" />
								<RowDetail>de {money(goal.targetCents)}</RowDetail>
							</Pressable>
						))}
						<Pressable
							className="mt-[18px] h-12 flex-row items-center justify-center gap-2.5 rounded-full border-[1.5px] border-input"
							accessibilityRole="button"
							onPress={() => setCreating(true)}
						>
							<PlusIcon size={20} colorClassName="accent-foreground" />
							<Text className="font-sans text-base text-foreground">Nueva meta</Text>
						</Pressable>
					</>
				) : null}
			</ScrollView>
			<RegisterDock />
			{selected && shown ? (
				<GoalSheet key={selected.key} goal={shown} isOpen={open} onClose={() => setOpen(false)} />
			) : null}
			{creating ? (
				<GoalScreen
					label="Nueva meta"
					name=""
					amount={null}
					onSubmit={async ({ name, cents }) => {
						if (!cents) return;
						await add({ name, targetCents: cents });
						void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
						setCreating(false);
					}}
					onClose={() => setCreating(false)}
				/>
			) : null}
		</View>
	);
}

export function SavingsErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus ahorros." retry={retry} />;
}
