import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { activityText, eventLine, groupEventsByDay } from "@quipu/backend/shared/activity";
import { formatCents } from "@quipu/backend/shared/budget";
import {
	addDays,
	formatDay,
	formatDayHeading,
	formatLimaTime,
	formatWeekdayDay,
} from "@quipu/backend/shared/dates";
import { queryOptions, useQuery, useSuspenseQueries } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { router } from "expo-router";
import { useState, useTransition } from "react";
import { ActivityIndicator, Pressable, SectionList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { ListRow } from "@/components/ui/list-row";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SheetHeader } from "@/components/ui/sheet-header";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { EmptyPersonal } from "@/features/home/empty-states";
import { EmptyHousehold } from "@/features/household/empty-household";
import { useSpace } from "@/features/household/space-context";
import {
	dayTotalCents,
	filterRows,
	FILTERS,
	groupByDay,
	movementText,
	type Row,
	rowAction,
	signedAmount,
	type Tone,
} from "@/features/movements/movement-rows";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { EditSavingSheet } from "@/features/savings/savings-sheet";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";

const TONE_TEXT = {
	default: "text-foreground",
	savings: "text-envelope-savings",
} as const satisfies Record<Tone, string>;

const ROW = "flex-row items-center justify-between gap-2.5 border-b border-border py-3";

/** Tappable only with `onPress`: a row the person cannot change stays a plain view. */
function MovementRow({
	row,
	goalName,
	onPress,
	testID,
}: {
	row: Row;
	goalName: string | null;
	onPress?: () => void;
	testID?: string;
}) {
	const { name, detail, amount, tone } = movementText(row, goalName);
	const content = (
		<>
			<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
				<View
					className={`size-2 shrink-0 rounded-full ${row.envelope ? ENVELOPE_DOT[row.envelope] : "bg-muted-foreground"}`}
				/>
				<View className="min-w-0 flex-1">
					<Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
						{name}
					</Text>
					<Text className="mt-0.5 text-[13px] text-muted-foreground" numberOfLines={1}>
						{detail}
					</Text>
				</View>
			</View>
			<Text className={`shrink-0 font-mono text-[15px] ${TONE_TEXT[tone]}`}>{amount}</Text>
		</>
	);

	if (!onPress)
		return (
			<View testID={testID} className={ROW}>
				{content}
			</View>
		);
	return (
		<Pressable
			accessibilityRole="button"
			testID={testID}
			onPress={onPress}
			className={`${ROW} min-h-11 active:opacity-60`}
		>
			{content}
		</Pressable>
	);
}

/** J14: a gasto or ingreso of the other person. Only its author changes it, so there are no buttons. */
function ReadOnlyMovement({ row, today }: { row: Row; today: string }) {
	// The author goes below, with its avatar.
	const { name, detail } = movementText({ ...row, who: null }, null);
	// «hoy, sáb 24 oct», like the design.
	const when = row.date === today ? "hoy, " : row.date === addDays(today, -1) ? "ayer, " : "";
	const day = when + formatWeekdayDay(row.date);

	return (
		<View testID="movement-readonly-sheet">
			<SheetHeader title={name} sub={[detail, day].filter(Boolean).join(" · ")} />
			<Text className="mt-3 font-mono text-[34px] leading-10 text-foreground">
				S/ {formatCents(row.amountCents)}
			</Text>
			{row.who ? (
				<View className="mt-5 flex-row items-center gap-2.5">
					<Avatar name={row.who} />
					<Text className="min-w-0 flex-1 text-[15px] text-foreground" numberOfLines={2}>
						Lo anotó {row.who}
					</Text>
				</View>
			) : null}
		</View>
	);
}

function MovementsSkeleton() {
	return (
		<View
			accessibilityLabel="Cargando"
			accessibilityState={{ busy: true }}
			className="gap-3.5 pt-3.5"
		>
			<Skeleton className="h-4 w-40 self-center" />
			<Skeleton className="h-11 w-64" />
			<Skeleton className="h-14" />
			<Skeleton className="h-14" />
			<Skeleton className="h-14" />
		</View>
	);
}

function MovementsList({ space, today }: { space: "personal" | "household"; today: string }) {
	const insets = useSafeAreaInsets();
	const [filterIndex, setFilterIndex] = useState(0);
	const [editingId, setEditingId] = useState<Row["id"] | null>(null);
	const [viewingId, setViewingId] = useState<Row["id"] | null>(null);
	const { readOnly } = useSpace();
	useEnsureOpen(space, today);
	const [{ data: list }, { data: goals }, { data: household }, { data: fund }, { data: home }] =
		useSuspenseQueries({
			queries: [
				queryOptions(convexQuery(api.transactions.list, { space, today })),
				queryOptions(convexQuery(api.goals.list, { space })),
				// An aporte is changed with the household's Plus, so its rows need it.
				queryOptions(convexQuery(api.household.get, {})),
				// Editing an ahorro or a retiro needs the fund and the Ahorro: the sheet opens filled.
				queryOptions(convexQuery(api.goals.fund, { space, today })),
				queryOptions(convexQuery(api.balances.getHome, { space, today })),
			],
		});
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

	const canRegister = !readOnly;

	const header = (
		<View>
			<Text className="mt-3.5 text-center font-mono text-[15px] text-foreground">
				{formatDay(list.startDate)} – {formatDay(list.endDate)}
			</Text>
			<View className="mt-3.5">
				<Chips
					options={FILTERS}
					selectedIndex={filterIndex}
					onChange={setFilterIndex}
					optionTestIDs={[
						"movements-filter-all",
						"movements-filter-expense",
						"movements-filter-income",
					]}
				/>
			</View>
		</View>
	);

	return (
		<>
			<SectionList
				className="flex-1"
				contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}
				sections={groupByDay(filterRows(list.rows, filter))}
				keyExtractor={(row) => row.id}
				stickySectionHeadersEnabled={false}
				ListHeaderComponent={header}
				ListEmptyComponent={
					<View>
						<Text testID="movements-empty" className="mt-[22px] text-sm text-muted-foreground">
							Aún no hay {filter === "Todos" ? "movimientos" : filter.toLowerCase()} en este ciclo.
						</Text>
						{filter === "Todos" && canRegister ? (
							<View className="mt-4">
								<Button
									label="Registrar gasto"
									testID="movements-empty-register"
									onPress={() => router.push({ pathname: "/register", params: { space } })}
								/>
							</View>
						) : null}
					</View>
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

function Movements({ space, today }: { space: "personal" | "household"; today: string }) {
	return (
		<LoadBoundary message="No pudimos cargar tus movimientos." fallback={<MovementsSkeleton />}>
			{/* A new space or day remounts the list: an open sheet never writes to the wrong one. */}
			<MovementsList key={`${space}-${today}`} space={space} today={today} />
		</LoadBoundary>
	);
}

type ActivityPage = FunctionReturnType<typeof api.activity.list>;

function ActivitySkeleton() {
	return (
		<View
			accessibilityLabel="Cargando"
			accessibilityState={{ busy: true }}
			className="gap-3.5 pt-8"
		>
			<Skeleton className="h-4 w-40" />
			<Skeleton className="h-14" />
			<Skeleton className="h-14" />
			<Skeleton className="h-14" />
		</View>
	);
}

/** The newest page, live, and the older ones that «Ver más» added, in one list: a day shared by two pages has one heading. */
function ActivityList({ first, today }: { first: ActivityPage; today: string }) {
	const insets = useSafeAreaInsets();
	const [cursors, setCursors] = useState<number[]>([]);
	// In a transition the loaded rows stay while the next page loads.
	const [loadingMore, startLoadingMore] = useTransition();
	const older = useSuspenseQueries({
		queries: cursors.map((before) => queryOptions(convexQuery(api.activity.list, { before }))),
	});
	const events = [first, ...older.map(({ data }) => data)].flatMap((page) => page.events);
	const next = (older.at(-1)?.data ?? first).next;

	return (
		<SectionList
			className="flex-1"
			contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_SPACE }}
			sections={groupEventsByDay(events).map((group) => ({ date: group.date, data: group.events }))}
			keyExtractor={(event) => event.id}
			stickySectionHeadersEnabled={false}
			ListEmptyComponent={
				<Text testID="activity-empty" className="mt-8 text-sm text-muted-foreground">
					Aún no hay cambios. La actividad aparecerá aquí.
				</Text>
			}
			renderSectionHeader={({ section }) => (
				<Text className="mt-8 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
					{formatDayHeading(section.date, today)}
				</Text>
			)}
			// J15: who changed what, and at what time. Only to look at: nothing is undone from here.
			renderItem={({ item }) => (
				<ListRow
					testID={`activity-row-${item.id}`}
					label={activityText(item.type, item.mine, item.who)}
					sub={eventLine(item)}
					value={formatLimaTime(item.at)}
				/>
			)}
			ListFooterComponent={
				next === null ? undefined : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Ver más"
						accessibilityState={{ busy: loadingMore }}
						testID="activity-more"
						disabled={loadingMore}
						// A second tap before the first one lands must not ask for the same page twice.
						onPress={() =>
							startLoadingMore(() =>
								setCursors((current) => (current.includes(next) ? current : [...current, next])),
							)
						}
						className="mt-4 min-h-11 items-center justify-center self-center px-3 active:opacity-60"
					>
						{loadingMore ? (
							<ActivityIndicator colorClassName="accent-primary" />
						) : (
							<Text className="text-[15px] font-semibold text-primary">Ver más</Text>
						)}
					</Pressable>
				)
			}
		/>
	);
}

function Activity({ today }: { today: string }) {
	const [{ data: first }] = useSuspenseQueries({
		queries: [queryOptions(convexQuery(api.activity.list, {}))],
	});
	// A new change moves the newest page, and the older pages, read from fixed cursors, would hide
	// the event between them: the list starts again from the newest page.
	return <ActivityList key={first.next ?? "last"} first={first} today={today} />;
}

const VIEWS = ["Movimientos", "Actividad"] as const;

/** Nuestro espacio has a second view, J15. It lives here: leaving the space goes back to Movimientos. */
function HouseholdMovements({ today }: { today: string }) {
	const [view, setView] = useState(0);

	return (
		<>
			<View className="mt-3.5">
				<Segmented
					options={VIEWS}
					selectedIndex={view}
					onChange={setView}
					optionTestIDs={["movements-view-movements", "movements-view-activity"]}
				/>
			</View>
			{view === 0 ? (
				<Movements space="household" today={today} />
			) : (
				<LoadBoundary
					message="No pudimos cargar la actividad. Intenta de nuevo."
					fallback={<ActivitySkeleton />}
				>
					<Activity today={today} />
				</LoadBoundary>
			)}
		</>
	);
}

export default function MovementsScreen() {
	const insets = useSafeAreaInsets();
	const { space, needsHousehold } = useSpace();
	const today = useLimaDate();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));

	return (
		<View className="flex-1 bg-background px-6" style={{ paddingTop: insets.top + 22 }}>
			<Text className="text-3xl font-semibold text-foreground">Movimientos</Text>
			{/* Without a personal plan its cycle cannot open: Primeros pasos first, like Inicio. */}
			{needsHousehold ? (
				<EmptyHousehold />
			) : space === "personal" && profile && !profile.plan ? (
				<EmptyPersonal />
			) : space === "household" ? (
				<HouseholdMovements today={today} />
			) : (
				<Movements space={space} today={today} />
			)}
		</View>
	);
}
