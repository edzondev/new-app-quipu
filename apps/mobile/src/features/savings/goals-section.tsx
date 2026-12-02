import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { GoalCard } from "./goal-card";
import type { Goal } from "./savings";

export function GoalsSection({
	goals,
	onNewGoal,
	onContribute,
	onEdit,
}: {
	goals: Goal[];
	onNewGoal: () => void;
	onContribute: (id: Goal["id"]) => void;
	onEdit: (id: Goal["id"]) => void;
}) {
	return (
		<View className="mt-[22px]">
			<View className="min-h-8 flex-row items-center justify-between">
				<Text className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
					Tus metas
				</Text>
				{goals.length === 0 ? null : (
					<Text className="text-xs text-muted-foreground">Cada una con su propio saldo</Text>
				)}
			</View>
			{goals.length === 0 ? (
				<View className="mt-1.5 rounded-[22px] border-[1.5px] border-dashed border-input px-[18px] pt-[18px] pb-4">
					<Text className="text-[15px] font-semibold text-foreground">Crea tu primera meta</Text>
					<Text className="mt-1 text-[13px] text-muted-foreground">
						Un viaje, una laptop, un curso. Cada meta junta su propio saldo.
					</Text>
					<View className="mt-3 self-start">
						<Button label="Crear meta" testID="savings-new-goal" onPress={onNewGoal} />
					</View>
				</View>
			) : (
				goals.map((goal, index) => (
					<GoalCard
						key={goal.id}
						goal={goal}
						index={index}
						onContribute={() => onContribute(goal.id)}
						onEdit={() => onEdit(goal.id)}
					/>
				))
			)}
			{goals.length === 0 ? null : (
				<View className="mt-3.5">
					<Button
						label="Nueva meta"
						variant="secondary"
						testID="savings-new-goal"
						onPress={onNewGoal}
					/>
				</View>
			)}
		</View>
	);
}
