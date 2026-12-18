// Movimientos: the cycle's movements by day, filtered by envelope. Swipe left to delete.
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import ReanimatedSwipeable, {
	type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated from "react-native-reanimated";
import { RegisterDock } from "@/features/register";
import { ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { DAY_LABELS, type DemoMovement, type Kind, useDemo } from "@/lib/demo";
import { Icon } from "@/lib/icons";
import {
	Chip,
	Dot,
	Empty,
	Eyebrow,
	Help,
	money,
	Pill,
	RowName,
	RowSub,
	RowValue,
	rise,
	Sheet,
	Tap,
	Title,
	useSheet,
} from "@/lib/ui";
import { MovementDelete, MovementSheet } from "./movement-sheet";

const KIND_LABELS: Record<Kind, string> = {
	...ENVELOPE_LABELS,
	income: "Ingreso",
	extra: "Ingreso extra",
};

function isIncome(movement: DemoMovement) {
	return movement.kind === "income" || movement.kind === "extra";
}

/** What a movement row shows: concept, envelope (or Pendiente) and the amount, income in green. */
export function MovementLine({ movement }: { movement: DemoMovement }) {
	const { kind } = movement;
	return (
		<>
			<View className="min-w-0 flex-1 gap-1">
				<RowName>{movement.concept}</RowName>
				<View className="flex-row items-center gap-1.5">
					{movement.pending ? <Pill label="Pendiente" /> : null}
					{kind === "income" || kind === "extra" ? null : <Dot envelope={kind} />}
					<RowSub>
						{KIND_LABELS[kind]}
						{movement.bank ? ` · ${movement.bank}` : ""}
					</RowSub>
				</View>
			</View>
			<RowValue tone={isIncome(movement) ? "income" : "plain"}>
				{isIncome(movement) ? "+" : ""}
				{money(movement.cents)}
			</RowValue>
		</>
	);
}

const FILTERS: { value: Envelope | "all"; label: string }[] = [
	{ value: "all", label: "Todos" },
	...ENVELOPES.map((envelope) => ({ value: envelope, label: ENVELOPE_LABELS[envelope] })),
];

export function MovementsScreen() {
	const { movements, freshId } = useDemo();
	const [filter, setFilter] = useState<Envelope | "all">("all");
	const sheet = useSheet<{ k: "edit" | "delete"; id: number }>();
	const content = sheet.content;
	const shown = movements.filter((m) => filter === "all" || m.kind === filter);
	const groups = DAY_LABELS.map((label, daysAgo) => {
		const items = shown.filter((m) => m.daysAgo === daysAgo);
		const spent = items.filter((m) => !isIncome(m)).reduce((sum, m) => sum + m.cents, 0);
		return { label, items, spent };
	}).filter((group) => group.items.length > 0);

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-[130px]">
				<Title>Movimientos</Title>
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					className="-mx-6 mt-3.5 mb-1.5"
					contentContainerClassName="gap-2 px-6"
				>
					{FILTERS.map((option) => (
						<Chip
							key={option.value}
							label={option.label}
							look={option.value === filter ? "small-selected" : "small-soft"}
							envelope={option.value === "all" ? undefined : option.value}
							onPress={() => setFilter(option.value)}
						/>
					))}
				</ScrollView>
				{groups.map((group) => (
					<View key={group.label}>
						<View className="mt-5 mb-0.5 flex-row items-center justify-between">
							<Eyebrow>{group.label}</Eyebrow>
							<Eyebrow>{group.spent ? money(group.spent) : ""}</Eyebrow>
						</View>
						{group.items.map((movement) => (
							<SwipeRow
								key={movement.id}
								movement={movement}
								fresh={movement.id === freshId}
								onEdit={() => sheet.show({ k: "edit", id: movement.id })}
								onDelete={() => sheet.show({ k: "delete", id: movement.id })}
							/>
						))}
					</View>
				))}
				{groups.length === 0 ? <Empty>Nada en este sobre todavía.</Empty> : null}
				<View className="mt-[18px]">
					<Help>Desliza un movimiento a la izquierda para eliminarlo. Tócalo para editar.</Help>
				</View>
			</ScrollView>
			<RegisterDock />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall={content?.k === "edit"}>
				{content?.k === "edit" ? (
					<MovementSheet key={sheet.key} id={content.id} onClose={sheet.close} />
				) : content?.k === "delete" ? (
					<MovementDelete key={sheet.key} id={content.id} onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

/** q-sw: past 35% of the row (or a quick flick) the row springs back and asks to delete it. */
function SwipeRow({
	movement,
	fresh,
	onEdit,
	onDelete,
}: {
	movement: DemoMovement;
	fresh: boolean;
	onEdit: () => void;
	onDelete: () => void;
}) {
	const [width, setWidth] = useState(0);
	const swipeable = useRef<SwipeableMethods>(null);
	return (
		<Animated.View
			entering={fresh ? rise : undefined}
			className="-mx-3"
			onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
		>
			<ReanimatedSwipeable
				ref={swipeable}
				friction={1}
				overshootRight={false}
				rightThreshold={width * 0.35}
				renderRightActions={() => (
					<View
						className="flex-row items-center justify-end bg-warning-foreground pr-[30px]"
						style={{ width }}
					>
						<Icon name="trash" size={22} colorClassName="accent-primary-foreground" />
					</View>
				)}
				onSwipeableWillOpen={() => {
					void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
					swipeable.current?.close();
					onDelete();
				}}
			>
				<Tap
					box="min-h-[60px] flex-row items-center justify-between gap-3 bg-background px-3 py-2.5"
					pressedBox="min-h-[60px] flex-row items-center justify-between gap-3 bg-muted px-3 py-2.5"
					scale={1}
					label={`${movement.concept}, ${money(movement.cents)}`}
					onPress={onEdit}
				>
					<MovementLine movement={movement} />
				</Tap>
			</ReanimatedSwipeable>
		</Animated.View>
	);
}
