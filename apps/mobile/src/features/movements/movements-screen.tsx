import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ErrorBoundaryProps } from "expo-router";
import { useRef, useState } from "react";
import { SectionList, Text, View } from "react-native";
import ReanimatedSwipeable, {
	type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import { Trash } from "reicon-react-native/icons/Trash";
import { withUniwind } from "uniwind";
import { RegisterDock } from "@/features/register";
import { ENVELOPE_DOT, ENVELOPE_LABELS } from "@/lib/budget";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { Eyebrow, LoadError, money, Row, RowDetail, RowValue } from "@/lib/ui";
import { groupByDay } from "./day-heading";
import { type ListRow, MovementSheet, rowName } from "./movement-sheet";

const TrashIcon = withUniwind(Trash);
const MONTH_NAMES =
	"enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(
		" ",
	);

/** The pocket under the concept. Income is told as on the web. */
function rowDetail(row: ListRow) {
	if (row.envelope)
		return { dot: ENVELOPE_DOT[row.envelope], label: ENVELOPE_LABELS[row.envelope] };
	const label = row.extra
		? "Ingreso · Extra"
		: row.startsOn
			? `Ingreso · Para ${MONTH_NAMES[Number(row.startsOn.split("-")[1]) - 1]}`
			: "Ingreso";
	return { dot: "size-2 rounded-full bg-success", label };
}

function MovementRow({
	row,
	onEdit,
	onDelete,
}: {
	row: ListRow;
	onEdit: () => void;
	onDelete: () => void;
}) {
	const swipeable = useRef<SwipeableMethods>(null);
	const detail = rowDetail(row);
	return (
		<ReanimatedSwipeable
			ref={swipeable}
			overshootRight={false}
			rightThreshold={48}
			renderRightActions={() => (
				<View className="w-24 items-end justify-center bg-warning-foreground pr-7.5">
					<TrashIcon size={22} colorClassName="accent-primary-foreground" />
				</View>
			)}
			onSwipeableOpen={() => {
				onDelete();
				swipeable.current?.close();
			}}
		>
			<View className="bg-background px-6">
				<Row
					name={rowName(row)}
					detail={
						<>
							<View className={detail.dot} />
							<RowDetail>{detail.label}</RowDetail>
						</>
					}
					value={
						row.kind === "income" ? (
							<RowValue tone="income">+ {money(row.amountCents)}</RowValue>
						) : (
							<RowValue>{money(row.amountCents)}</RowValue>
						)
					}
					onPress={onEdit}
				/>
			</View>
		</ReanimatedSwipeable>
	);
}

type Selected = { row: ListRow; mode: "edit" | "delete"; key: number };

/** V: this cycle's movements by day. Touch a row to edit it, swipe it to delete it. */
export function MovementsScreen() {
	const today = useOpenCycle();
	const list = useQuery(api.transactions.list, today ? { today } : "skip");
	const [selected, setSelected] = useState<Selected | null>(null);
	const [open, setOpen] = useState(false);
	const sections = list && today ? groupByDay(list.rows, today) : [];

	function select(row: ListRow, mode: Selected["mode"]) {
		// A new key starts the sheet fresh; keeping the last one lets it close with its content.
		setSelected({ row, mode, key: (selected?.key ?? 0) + 1 });
		setOpen(true);
	}

	return (
		<View className="flex-1 bg-background pt-safe">
			<SectionList
				sections={sections}
				keyExtractor={(row) => row.id}
				stickySectionHeadersEnabled={false}
				contentContainerClassName="pb-28"
				ListHeaderComponent={
					<Text className="mt-2.5 mb-4.5 px-6 font-display text-[30px] leading-[35px] text-foreground">
						Movimientos
					</Text>
				}
				ListEmptyComponent={
					list ? (
						<Text className="px-6 font-sans text-[15px] text-muted-foreground">
							Aún no hay movimientos en este ciclo.
						</Text>
					) : undefined
				}
				renderSectionHeader={({ section }) => (
					<View className="px-6 pt-3.5 pb-0.5">
						<Eyebrow>{section.title}</Eyebrow>
					</View>
				)}
				renderItem={({ item }) => (
					<MovementRow
						row={item}
						onEdit={() => select(item, "edit")}
						onDelete={() => select(item, "delete")}
					/>
				)}
			/>
			<RegisterDock />
			{selected ? (
				<MovementSheet
					key={selected.key}
					row={selected.row}
					startMode={selected.mode}
					isOpen={open}
					onClose={() => setOpen(false)}
				/>
			) : null}
		</View>
	);
}

export function MovementsErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tus movimientos." retry={retry} />;
}
