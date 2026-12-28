// A goal's sheets: its progress and top-ups, deleting it, and a new goal (also from Inicio).
import { api } from "@quipu/backend/convex/_generated/api";
import { useStore } from "@tanstack/react-form";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Text, View } from "react-native";
import { amountSchema, parseCents } from "@/lib/amount";
import { saveForm, useAppForm, useSave } from "@/lib/form";
import { showToast } from "@/lib/toast";
import {
	Amount,
	Bar,
	Button,
	Chip,
	Eyebrow,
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

export type Goal = FunctionReturnType<typeof api.goals.list>["goals"][number];

const TOP_UPS = [2000, 5000, 10000];

/** A goal: how far it is and the top-ups from Ahorro general. */
export function GoalSheet({
	goal,
	generalCents,
	onClose,
	onDelete,
}: {
	goal: Goal;
	/** What Ahorro general has to give. */
	generalCents: number;
	onClose: () => void;
	onDelete: () => void;
}) {
	const fund = useMutation(api.goals.fund).withOptimisticUpdate((store, { id, amountCents }) => {
		const list = store.getQuery(api.goals.list, {});
		if (!list) return;
		// It all leaves `freeCents`, even what comes from this cycle: Ahorro general only shows their sum.
		store.setQuery(
			api.goals.list,
			{},
			{
				freeCents: list.freeCents - amountCents,
				goals: list.goals.map((other) =>
					other.id === id ? { ...other, savedCents: other.savedCents + amountCents } : other,
				),
			},
		);
	});
	const { save, saving, error } = useSave();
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
				<Eyebrow>Aportar desde Ahorro general · {money(generalCents)}</Eyebrow>
			</View>
			<View className="mt-2.5 flex-row flex-wrap gap-2">
				{TOP_UPS.map((cents) => (
					<Chip
						key={cents}
						label={`+ S/ ${cents / 100}`}
						look={generalCents < cents ? "soft" : "plain"}
						onPress={
							generalCents < cents || saving
								? undefined
								: () =>
										void save(async () => {
											void Haptics.selectionAsync();
											await fund({ id: goal.id, amountCents: cents });
										})
						}
					/>
				))}
			</View>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<View className="mt-auto gap-1 pt-[22px]">
				<Button label="Listo" onPress={onClose} />
				<TextButton label="Eliminar meta" tone="warning" onPress={onDelete} />
			</View>
		</View>
	);
}

/** Deleting a goal asks where its money goes. */
export function GoalDeleteSheet({ goal, onClose }: { goal: Goal; onClose: () => void }) {
	const remove = useMutation(api.goals.remove);
	const { save, saving, error } = useSave();
	const [to, setTo] = useState<"savings" | "wants">("savings");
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
					on={to === "wants"}
					title="Pasar a lo que puedes gastar"
					sub="Se suma a Gustos"
					onPress={() => setTo("wants")}
				/>
			</View>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Eliminar meta"
					variant="warning"
					waiting={saving}
					onPress={() =>
						save(async () => {
							await remove({ id: goal.id, to });
							onClose();
							showToast(`${goal.name} eliminada`);
						})
					}
				/>
				{saving ? null : <TextButton label="Cancelar" onPress={onClose} />}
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
	const add = useMutation(api.goals.add);
	const form = useAppForm({
		defaultValues: { name, target: "" },
		onSubmit: async ({ value, formApi }) => {
			const goal = { name: value.name.trim(), targetCents: parseCents(value.target) ?? 0 };
			await saveForm(formApi, "target", async () => {
				await add(goal);
				onClose();
				showToast(`Meta creada: ${goal.name}`);
			});
		},
	});
	const hasName = useStore(form.store, (state) => state.values.name.trim() !== "");
	const cents = useStore(form.store, (state) => parseCents(state.values.target)) ?? 0;
	return (
		<View className="flex-1">
			<Heading>Nueva meta</Heading>
			<form.AppField name="name">
				{(field) => (
					<field.TextField label="¿Para qué?" placeholder="Ej.: Viaje a Cusco" maxLength={40} />
				)}
			</form.AppField>
			<form.AppField name="target" validators={{ onSubmit: amountSchema }}>
				{(field) => (
					<field.TextField
						label="¿Cuánto necesitas?"
						keyboardType="decimal-pad"
						placeholder="S/ 0.00"
					/>
				)}
			</form.AppField>
			{cents > 0 ? (
				<View className="mt-2">
					<Help>Con {money(Math.ceil(cents / 600) * 100)} por ciclo la logras en 6 meses.</Help>
				</View>
			) : null}
			<SheetActions>
				<form.AppForm>
					<form.SubmitButton label="Crear meta" waiting={!hasName || cents <= 0} />
				</form.AppForm>
			</SheetActions>
		</View>
	);
}
