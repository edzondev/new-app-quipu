import { formatDayHeading } from "@quipu/backend/shared/dates";
import { router } from "expo-router";
import { useState } from "react";
import { SectionList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { Space } from "@/features/household/space";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { EditSavingSheet } from "@/features/savings/edit-saving-sheet";
import { MovementRow } from "./movement-row";
import {
	dayTotalCents,
	FILTERS,
	filterRows,
	groupByDay,
	type Row,
	rowAction,
	signedAmount,
} from "./movement-rows";
import { MovementsEmpty } from "./movements-empty";
import { MovementsHeader } from "./movements-header";
import { ReadOnlyMovement } from "./read-only-movement";
import { useMovementsData } from "./use-movements-data";

export function MovementsList({ space, today }: { space: Space; today: string }) {
	const insets = useSafeAreaInsets();
	const [filterIndex, setFilterIndex] = useState(0);
	const [editingId, setEditingId] = useState<Row["id"] | null>(null);
	const [viewingId, setViewingId] = useState<Row["id"] | null>(null);
	const { list, goals, household, fund, home } = useMovementsData(space, today);
	const filter = FILTERS[filterIndex];
	// Each sheet looks its row up in the live list: gone (deleted elsewhere), it closes.
	const editing = list.rows.find((row) => row.id === editingId) ?? null;
	const viewing = list.rows.find((row) => row.id === viewingId) ?? null;

	function open(row: Row, action: NonNullable<ReturnType<typeof rowAction>>) {
		if (action === "editSaving") setEditingId(row.id);
		else if (action === "view") setViewingId(row.id);
		else if (action === "plus") router.push("/plus?feature=space");
		else router.push({ pathname: "/register", params: { space, edit: row.id } });
	}

	return (
		<>
			<SectionList
				className="flex-1"
				contentContainerStyle={{
					flexGrow: 1,
					paddingBottom: insets.bottom + TAB_BAR_SPACE,
				}}
				sections={groupByDay(filterRows(list.rows, filter))}
				keyExtractor={(row) => row.id}
				stickySectionHeadersEnabled={false}
				ListHeaderComponent={
					<MovementsHeader
						startDate={list.startDate}
						endDate={list.endDate}
						filterIndex={filterIndex}
						onFilter={setFilterIndex}
					/>
				}
				ListEmptyComponent={
					<MovementsEmpty
						space={space}
						filtered={filter !== "Todos"}
						onClearFilter={() => setFilterIndex(0)}
					/>
				}
				renderSectionHeader={({ section }) => (
					<View className="mt-[22px] flex-row items-baseline justify-between gap-2.5">
						<Text className="shrink text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
							{formatDayHeading(section.title, today)}
						</Text>
						<Text className="shrink-0 font-mono text-[13px] text-muted-foreground">
							{signedAmount(dayTotalCents(section.data))}
						</Text>
					</View>
				)}
				renderItem={({ item }) => {
					const action = rowAction(item, { space, household });
					return (
						<MovementRow
							row={item}
							goalName={goals.find((goal) => goal.id === item.goalId)?.name ?? null}
							onPress={action ? () => open(item, action) : undefined}
							testID={`movement-row-${item.id}`}
						/>
					);
				}}
			/>
			<BottomSheet isPresented={editing !== null} onDismiss={() => setEditingId(null)}>
				{editing ? (
					<EditSavingSheet
						key={editing.id}
						space={space}
						row={editing}
						fund={fund}
						goals={goals}
						savingsCents={home.savingsCents}
						// An answer that comes after this sheet closed must not close the next one.
						onDone={() => setEditingId((current) => (current === editing.id ? null : current))}
					/>
				) : null}
			</BottomSheet>
			<BottomSheet isPresented={viewing !== null} onDismiss={() => setViewingId(null)}>
				{viewing ? <ReadOnlyMovement row={viewing} today={today} /> : null}
			</BottomSheet>
		</>
	);
}
