import { wholeSoles } from "@quipu/backend/shared/budget";
import { Pressable, Text, View } from "react-native";
import Check from "reicon-react-native/icons/Check";
import Plus from "reicon-react-native/icons/Plus";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { useThemeColor } from "@/lib/use-theme-color";
import { ProgressBar } from "./progress-bar";
import { type Goal, goalPercent, missingCents, targetMonthLabel } from "./savings";

const GOAL_COLORS = ["wants", "needs", "savings"] as const;

/** Tapping the card opens «Editar meta» (decided 25 nov); «Aportar» stays while the goal is not reached. */
export function GoalCard({
	goal,
	index,
	onContribute,
	onEdit,
}: {
	goal: Goal;
	index: number;
	onContribute: () => void;
	onEdit: () => void;
}) {
	const foreground = useThemeColor("--color-foreground");
	const color = ENVELOPE_DOT[GOAL_COLORS[index % GOAL_COLORS.length]];
	const savings = useThemeColor("--color-envelope-savings");
	const done = goal.savedCents >= goal.targetCents;
	const line = done
		? "Meta alcanzada"
		: `${targetMonthLabel(goal.targetMonth)} · faltan S/ ${wholeSoles(missingCents(goal.savedCents, goal.targetCents))}`;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Editar meta ${goal.name}`}
			testID={`goal-row-${goal.id}`}
			// TalkBack reads the card as one button, so its «Aportar» is offered as an action of it.
			accessibilityActions={done ? [] : [{ name: "contribute", label: "Aportar" }]}
			onAccessibilityAction={(event) => {
				if (event.nativeEvent.actionName === "contribute") onContribute();
			}}
			onPress={onEdit}
			className="border-b border-border py-3.5 active:opacity-80"
		>
			<View className="flex-row items-center justify-between gap-2">
				<View className="min-w-0 flex-1">
					<View className="flex-row items-center gap-2.5">
						<View className={`size-2 shrink-0 rounded-full ${color}`} />
						<Text
							className="min-w-0 flex-1 text-[15px] font-semibold text-foreground"
							numberOfLines={1}
						>
							{goal.name}
						</Text>
					</View>
					<Text className="mt-0.5 text-xs text-muted-foreground" numberOfLines={1}>
						{line}
					</Text>
				</View>
				{done ? (
					<View className="shrink-0 flex-row items-center gap-1">
						<Check size={14} color={savings} />
						<Text className="text-[13px] font-semibold text-envelope-savings">Lista</Text>
					</View>
				) : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={`Aportar a ${goal.name}`}
						testID={`goal-contribute-${goal.id}`}
						onPress={onContribute}
						className="min-h-11 shrink-0 flex-row items-center gap-1 active:opacity-60"
					>
						<Plus size={14} color={foreground} />
						<Text className="text-[13px] font-semibold text-foreground">Aportar</Text>
					</Pressable>
				)}
			</View>
			<View className="mt-1 flex-row items-baseline gap-1.5">
				<Text className="font-mono text-lg text-foreground">S/ {wholeSoles(goal.savedCents)}</Text>
				<Text className="text-xs text-muted-foreground">de S/ {wholeSoles(goal.targetCents)}</Text>
			</View>
			<View className="mt-2">
				<ProgressBar
					percent={goalPercent(goal.savedCents, goal.targetCents)}
					height="h-[5px]"
					fill={color}
				/>
			</View>
		</Pressable>
	);
}
