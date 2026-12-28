// Movimientos: the cycle's movements by day, filtered by envelope. Swipe left to delete.
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ErrorBoundaryProps } from "expo-router";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { ScrollView, SectionList, useWindowDimensions, View } from "react-native";
import { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import ReanimatedSwipeable, {
	type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { RegisterDock } from "@/features/register";
import { ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { Icon } from "@/lib/icons";
import {
	Chip,
	Dot,
	Empty,
	Eyebrow,
	Help,
	LoadError,
	Loading,
	money,
	RowName,
	RowSub,
	RowValue,
	Sheet,
	Tap,
	Title,
	useSheet,
} from "@/lib/ui";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { groupByDay } from "./day-heading";
import { MovementDelete, MovementSheet } from "./movement-sheet";
import { conceptOf, labelOf, type ListRow } from "./row";

/** What a movement row shows: concept, envelope and the amount, income in green. */
export function MovementLine({ row }: { row: ListRow }) {
	return (
		<>
			<View className="min-w-0 flex-1 gap-1">
				<RowName>{conceptOf(row)}</RowName>
				<View className="flex-row items-center gap-1.5">
					{row.envelope ? <Dot envelope={row.envelope} /> : null}
					<RowSub>{labelOf(row)}</RowSub>
				</View>
			</View>
			<RowValue tone={row.envelope ? "plain" : "income"}>
				{row.envelope ? "" : "+"}
				{money(row.amountCents)}
			</RowValue>
		</>
	);
}

const FILTERS: { value: Envelope | "all"; label: string }[] = [
	{ value: "all", label: "Todos" },
	...ENVELOPES.map((envelope) => ({ value: envelope, label: ENVELOPE_LABELS[envelope] })),
];

export function MovementsScreen() {
	const today = useOpenCycle();
	const list = useQuery(api.transactions.list, today ? { today } : "skip");
	const [filter, setFilter] = useState<Envelope | "all">("all");
	const sheet = useSheet<{ k: "edit" | "delete"; row: ListRow }>();
	// `sheet` is new each time it opens or closes; `show` is not, and the rows only need that.
	const { content, show } = sheet;
	const shown = list?.rows.filter((row) => filter === "all" || row.envelope === filter) ?? [];

	return (
		<View className="flex-1 bg-background pt-safe">
			<SectionList
				sections={today ? groupByDay(shown, today) : []}
				keyExtractor={(row) => row.id}
				// The rows' swipe is a gesture-handler pan: with React Native's scroll view it cancels a
				// scroll that drifts 10 px sideways. This one keeps the scroll once it has started.
				renderScrollComponent={(props) => <GestureScrollView {...props} />}
				stickySectionHeadersEnabled={false}
				contentContainerClassName="px-6 pt-3.5 pb-[130px]"
				ListHeaderComponent={
					<View>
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
					</View>
				}
				renderSectionHeader={({ section }) => {
					const spent = section.data.reduce(
						(sum, row) => (row.envelope ? sum + row.amountCents : sum),
						0,
					);
					return (
						<View className="mt-5 mb-0.5 flex-row items-center justify-between">
							<Eyebrow>{section.title}</Eyebrow>
							<Eyebrow>{spent ? money(spent) : ""}</Eyebrow>
						</View>
					);
				}}
				renderItem={({ item }) => (
					<SwipeRow
						row={item}
						onEdit={() => show({ k: "edit", row: item })}
						onDelete={() => show({ k: "delete", row: item })}
					/>
				)}
				ListEmptyComponent={
					list ? (
						<Empty>
							{filter === "all"
								? "Aún no hay movimientos en este ciclo."
								: "Nada en este sobre todavía."}
						</Empty>
					) : (
						<Loading />
					)
				}
				ListFooterComponent={
					<View className="mt-[18px]">
						<Help>Desliza un movimiento a la izquierda para eliminarlo. Tócalo para editar.</Help>
					</View>
				}
			/>
			<RegisterDock />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall={content?.k === "edit"}>
				{content?.k === "edit" ? (
					<MovementSheet key={sheet.key} row={content.row} onClose={sheet.close} />
				) : content?.k === "delete" ? (
					<MovementDelete key={sheet.key} row={content.row} onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

export function MovementsErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus movimientos." retry={retry} />;
}

/** q-sw: past 35% of the row (or a quick flick) the row springs back and asks to delete it. */
function SwipeRow({
	row,
	onEdit,
	onDelete,
}: {
	row: ListRow;
	onEdit: () => void;
	onDelete: () => void;
}) {
	// The screen without the 12 px the row leaves on each side: px-6 of the list less its own -mx-3.
	const width = useWindowDimensions().width - 24;
	const swipeable = useRef<SwipeableMethods>(null);
	return (
		<View className="-mx-3">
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
					label={`${conceptOf(row)}, ${money(row.amountCents)}`}
					onPress={onEdit}
				>
					<MovementLine row={row} />
				</Tap>
			</ReanimatedSwipeable>
		</View>
	);
}
