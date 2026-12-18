import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Text, View } from "react-native";
import { useOneAtATime } from "@/lib/form";
import { Button, Chevron, ErrorText, errorText, money, Row, RowValue, Sheet } from "@/lib/ui";
import { GoalScreen } from "./goal-screen";
import { progressPercent } from "./progress";

export type Goal = FunctionReturnType<typeof api.goals.list>["goals"][number];

const BARS = {
	row: "h-1.5 overflow-hidden rounded-[3px] bg-muted",
	sheet: "mt-3.5 mb-0.5 h-2 overflow-hidden rounded-[3px] bg-muted",
};

/** The goal's progress bar. Its width is the only inline style: it changes with each goal. */
export function GoalBar({
	savedCents,
	targetCents,
	size,
}: {
	savedCents: number;
	targetCents: number;
	size: keyof typeof BARS;
}) {
	return (
		<View className={BARS[size]}>
			<View
				className="h-full rounded-[3px] bg-envelope-savings"
				style={{ width: `${progressPercent(savedCents, targetCents)}%` }}
			/>
		</View>
	);
}

function success() {
	void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/**
 * Z (Nombre, Meta, Ahorrado, «Guardar» and «Eliminar») and AA (delete) for one goal. Each row opens
 * its full screen and the sheet hides meanwhile. Nombre and Meta wait for «Guardar»; Aportar saves
 * on its own check. Deleting moves what the goal has to Ahorro general, without asking.
 */
export function GoalSheet({
	goal,
	isOpen,
	onClose,
}: {
	goal: Goal;
	isOpen: boolean;
	onClose: () => void;
}) {
	const [mode, setMode] = useState<"edit" | "delete">("edit");
	// Only what was edited here; the rest follows the live goal, so «Guardar» does not write back
	// a name or target changed on another device while this sheet was open.
	const [editedName, setName] = useState<string | null>(null);
	const [editedTarget, setTargetCents] = useState<number | null>(null);
	const name = editedName ?? goal.name;
	const targetCents = editedTarget ?? goal.targetCents;
	const [asking, setAsking] = useState<"name" | "target" | "contribute" | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const update = useMutation(api.goals.update);
	const remove = useMutation(api.goals.remove);
	const addSaving = useMutation(api.transactions.addSaving);

	function run(action: () => Promise<null>, onDone: () => void) {
		return async () => {
			setError(null);
			setBusy(true);
			// No «finally»: React Compiler does not handle it yet and would skip this component.
			try {
				await action();
				setBusy(false);
				onDone();
			} catch (caught) {
				setBusy(false);
				setError(errorText(caught));
			}
		};
	}

	const save = useOneAtATime(
		run(
			// The month is sent back as it was: without it the server clears it.
			() => update({ id: goal.id, name, targetCents, targetMonth: goal.targetMonth ?? undefined }),
			() => {
				success();
				onClose();
			},
		),
	);
	const erase = useOneAtATime(run(() => remove({ id: goal.id }), onClose));

	return (
		<>
			<Sheet isPresented={isOpen && asking === null} onDismiss={onClose}>
				{mode === "edit" ? (
					<View>
						<Text
							className="mt-1 mb-1.5 font-display text-[25px] leading-[30px] text-foreground"
							numberOfLines={1}
						>
							{name}
						</Text>
						<Row
							name="Nombre"
							value={
								<>
									<RowValue>{name}</RowValue>
									<Chevron />
								</>
							}
							onPress={() => setAsking("name")}
						/>
						<Row
							name="Meta"
							value={
								<>
									<RowValue>{money(targetCents)}</RowValue>
									<Chevron />
								</>
							}
							onPress={() => setAsking("target")}
						/>
						<Row
							name="Ahorrado"
							value={
								<>
									<RowValue>{money(goal.savedCents)}</RowValue>
									<Chevron />
								</>
							}
							onPress={() => setAsking("contribute")}
						/>
						<GoalBar savedCents={goal.savedCents} targetCents={targetCents} size="sheet" />
						{error ? (
							<View className="mt-3">
								<ErrorText>{error}</ErrorText>
							</View>
						) : null}
						<View className="mt-4.5 gap-1">
							<Button label="Guardar" variant="primary" disabled={busy} onPress={save} />
							<Button
								label="Eliminar"
								variant="text-warning"
								disabled={busy}
								onPress={() => {
									setError(null);
									setMode("delete");
								}}
							/>
						</View>
					</View>
				) : (
					<View>
						<Text className="mt-1 mb-1.5 font-display text-[25px] leading-[30px] text-foreground">
							¿Eliminar {goal.name}?
						</Text>
						<Text className="font-sans text-[15px] leading-[22px] text-muted-foreground">
							Tiene {money(goal.savedCents)}
						</Text>
						{error ? (
							<View className="mt-3">
								<ErrorText>{error}</ErrorText>
							</View>
						) : null}
						<View className="mt-4.5 gap-1">
							<Button label="Eliminar" variant="warning" disabled={busy} onPress={erase} />
							<Button label="Cancelar" variant="text" disabled={busy} onPress={onClose} />
						</View>
					</View>
				)}
			</Sheet>
			{asking === "name" ? (
				<GoalScreen
					label="Nombre"
					name={name}
					onSubmit={(typed) => {
						setName(typed.name);
						setAsking(null);
					}}
					onClose={() => setAsking(null)}
				/>
			) : null}
			{asking === "target" ? (
				<GoalScreen
					label="Meta"
					amount={targetCents}
					note={name}
					onSubmit={({ cents }) => {
						if (cents) setTargetCents(cents);
						setAsking(null);
					}}
					onClose={() => setAsking(null)}
				/>
			) : null}
			{asking === "contribute" ? (
				<GoalScreen
					label="Aportar"
					amount={null}
					note={goal.name}
					onSubmit={async ({ cents }) => {
						if (!cents) return;
						await addSaving({ goalId: goal.id, amountCents: cents });
						success();
						setAsking(null);
					}}
					onClose={() => setAsking(null)}
				/>
			) : null}
		</>
	);
}
