// Ahorros: the general savings and the goals.
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ErrorBoundaryProps } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { RegisterDock } from "@/features/register";
import {
	Amount,
	Bar,
	Button,
	Chevron,
	Empty,
	Eyebrow,
	LoadError,
	Loading,
	money,
	RowName,
	RowSub,
	RowValue,
	Section,
	Sheet,
	Tap,
	Title,
	useSheet,
} from "@/lib/ui";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { type Goal, GoalDeleteSheet, GoalNewSheet, GoalSheet } from "./goal-sheet";
import { progressPercent } from "./progress";

type Content = { k: "goal" | "delete"; id: Goal["id"] } | { k: "new" };

export function SavingsScreen() {
	const today = useOpenCycle();
	const home = useQuery(api.balances.getHome, today ? { today } : "skip");
	const savings = useQuery(api.goals.list);
	const sheet = useSheet<Content>();
	const content = sheet.content;
	// What is set aside this cycle and what was saved before without a goal.
	const generalCents = home && savings ? home.savingsCents + savings.freeCents : null;
	const goal =
		content && content.k !== "new"
			? savings?.goals.find((other) => other.id === content.id)
			: undefined;
	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-[130px]">
				<Title>Ahorros</Title>
				{savings && generalCents !== null ? (
					<>
						<View className="mt-1.5 rounded-3xl bg-warm px-5 pt-5 pb-[18px]">
							<Eyebrow>Ahorro general</Eyebrow>
							<View className="my-2.5">
								<Amount cents={generalCents} size="l" />
							</View>
							<Text className="font-sans text-[13px] leading-[19px] text-muted-foreground">
								Lo que apartas cada ciclo llega aquí. Pásalo a tus metas cuando quieras.
							</Text>
						</View>
						<Section title="Metas">
							<Eyebrow>
								{savings.goals.length
									? money(savings.goals.reduce((sum, goal) => sum + goal.savedCents, 0))
									: ""}
							</Eyebrow>
						</Section>
						{savings.goals.map((goal) => (
							<Tap
								key={goal.id}
								className="-mx-3"
								box="min-h-[60px] gap-[9px] rounded-2xl px-3 py-2.5"
								pressedBox="min-h-[60px] gap-[9px] rounded-2xl bg-muted px-3 py-2.5"
								scale={1}
								label={goal.name}
								onPress={() => sheet.show({ k: "goal", id: goal.id })}
							>
								<View className="flex-row items-center justify-between gap-3">
									<RowName>{goal.name}</RowName>
									<View className="flex-row items-center gap-1">
										<RowValue>{money(goal.savedCents)}</RowValue>
										<Chevron />
									</View>
								</View>
								<Bar envelope="savings" fraction={goal.savedCents / goal.targetCents} />
								<RowSub>
									de {money(goal.targetCents)} ·{" "}
									{progressPercent(goal.savedCents, goal.targetCents)}%
								</RowSub>
							</Tap>
						))}
						{savings.goals.length === 0 ? (
							<Empty>
								Aún no tienes metas. Ponle nombre a lo que quieres y te decimos cuánto apartar.
							</Empty>
						) : null}
						<View className="mt-4">
							<Button
								label="Nueva meta"
								variant="ghost-small"
								icon="plus"
								onPress={() => sheet.show({ k: "new" })}
							/>
						</View>
					</>
				) : (
					<Loading />
				)}
			</ScrollView>
			<RegisterDock />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall>
				{content?.k === "new" ? (
					<GoalNewSheet key={sheet.key} name="" onClose={sheet.close} />
				) : goal && content?.k === "delete" ? (
					<GoalDeleteSheet key={sheet.key} goal={goal} onClose={sheet.close} />
				) : goal && generalCents !== null ? (
					<GoalSheet
						key={sheet.key}
						goal={goal}
						generalCents={generalCents}
						onClose={sheet.close}
						onDelete={() => sheet.swap({ k: "delete", id: goal.id })}
					/>
				) : null}
			</Sheet>
		</View>
	);
}

export function SavingsErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus ahorros." retry={retry} />;
}
