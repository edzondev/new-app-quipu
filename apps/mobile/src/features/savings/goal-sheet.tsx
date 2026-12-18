// A goal's sheets: its progress and top-ups, deleting it, and a new goal (also from Inicio).
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Text, View } from "react-native";
import { parseCents } from "@/lib/amount";
import { addGoal, deleteGoal, fundGoal, useDemo } from "@/lib/demo";
import {
	Amount,
	Bar,
	Button,
	Chip,
	Eyebrow,
	Field,
	Heading,
	Help,
	Lead,
	money,
	Radio,
	RowSub,
	SheetActions,
	Tap,
	TextButton,
} from "@/lib/ui";
import { progressPercent } from "./progress";

const TOP_UPS = [2000, 5000, 10000];

/** A goal: how far it is and the top-ups from Ahorro general. */
export function GoalSheet({
	id,
	onClose,
	onDelete,
}: {
	id: number;
	onClose: () => void;
	onDelete: () => void;
}) {
	const { goals, envelopes } = useDemo();
	const goal = goals.find((g) => g.id === id);
	if (!goal) return null;
	return (
		<View className="flex-1">
			<Heading>{goal.name}</Heading>
			<View className="mt-2.5 flex-row items-end gap-2.5">
				<Amount cents={goal.savedCents} size="l" />
				<RowSub>de {money(goal.targetCents)}</RowSub>
			</View>
			<View className="mt-4 mb-2">
				<Bar envelope="savings" fraction={goal.savedCents / goal.targetCents} big />
			</View>
			<RowSub>
				{progressPercent(goal.savedCents, goal.targetCents)}% · te faltan{" "}
				{money(Math.max(0, goal.targetCents - goal.savedCents))}
			</RowSub>
			<View className="mt-6">
				<Eyebrow>Aportar desde Ahorro general · {money(envelopes.savings)}</Eyebrow>
			</View>
			<View className="mt-2.5 flex-row flex-wrap gap-2">
				{TOP_UPS.map((cents) => (
					<Chip
						key={cents}
						label={`+ S/ ${cents / 100}`}
						look={envelopes.savings < cents ? "soft" : "plain"}
						onPress={
							envelopes.savings < cents
								? undefined
								: () => {
										void Haptics.selectionAsync();
										fundGoal(id, cents);
									}
						}
					/>
				))}
			</View>
			<View className="mt-auto gap-1 pt-[22px]">
				<Button label="Listo" onPress={onClose} />
				<TextButton label="Eliminar meta" tone="warning" onPress={onDelete} />
			</View>
		</View>
	);
}

/** Deleting a goal asks where its money goes. */
export function GoalDeleteSheet({ id, onClose }: { id: number; onClose: () => void }) {
	const goal = useDemo().goals.find((g) => g.id === id);
	const [to, setTo] = useState<"savings" | "spend">("savings");
	if (!goal) return null;
	return (
		<View className="flex-1">
			<Heading>¿Eliminar {goal.name}?</Heading>
			<Lead>Tiene {money(goal.savedCents)}. ¿A dónde lo pasamos?</Lead>
			<View className="mt-3">
				<Option
					on={to === "savings"}
					title="Pasar a Ahorro general"
					sub="Sigue apartado para otra meta"
					onPress={() => setTo("savings")}
				/>
				<Option
					on={to === "spend"}
					title="Pasar a lo que puedes gastar"
					sub="Se suma a Gustos"
					onPress={() => setTo("spend")}
				/>
			</View>
			<SheetActions>
				<Button
					label="Eliminar meta"
					variant="warning"
					onPress={() => {
						onClose();
						deleteGoal(id, to);
					}}
				/>
				<TextButton label="Cancelar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/** q-opt: a choice with its radio and a line under it. */
function Option({
	on,
	title,
	sub,
	onPress,
}: {
	on: boolean;
	title: string;
	sub: string;
	onPress: () => void;
}) {
	return (
		<Tap
			className="mt-2"
			box={
				on
					? "min-h-[58px] flex-row items-center gap-3 rounded-[18px] border-[1.5px] border-foreground bg-popover px-4 py-2"
					: "min-h-[58px] flex-row items-center gap-3 rounded-[18px] border-[1.5px] border-muted bg-muted px-4 py-2"
			}
			role="radio"
			selected={on}
			label={title}
			onPress={onPress}
		>
			<Radio on={on} />
			<View className="flex-1">
				<Text className="font-sans text-[15px] text-foreground">{title}</Text>
				<Text className="font-sans text-[12.5px] text-muted-foreground">{sub}</Text>
			</View>
		</Tap>
	);
}

/** Nueva meta: a name and an amount. It says how much a cycle reaches it in 6 months. */
export function GoalNewSheet({ name, onClose }: { name: string; onClose: () => void }) {
	const [goalName, setGoalName] = useState(name);
	const [target, setTarget] = useState("");
	const cents = parseCents(target) ?? 0;
	return (
		<View className="flex-1">
			<Heading>Nueva meta</Heading>
			<Field
				label="¿Para qué?"
				value={goalName}
				onChangeText={setGoalName}
				placeholder="Ej.: Viaje a Cusco"
			/>
			<Field
				label="¿Cuánto necesitas?"
				value={target}
				onChangeText={setTarget}
				keyboardType="decimal-pad"
				placeholder="S/ 0.00"
			/>
			{cents > 0 ? (
				<View className="mt-2">
					<Help>Con {money(Math.ceil(cents / 600) * 100)} por ciclo la logras en 6 meses.</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Crear meta"
					waiting={!goalName.trim() || cents <= 0}
					onPress={() => {
						onClose();
						addGoal(goalName.trim(), cents);
					}}
				/>
			</SheetActions>
		</View>
	);
}
