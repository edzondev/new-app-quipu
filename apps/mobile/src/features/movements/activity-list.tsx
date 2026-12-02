import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { activityText, eventLine, groupEventsByDay } from "@quipu/backend/shared/activity";
import { formatDayHeading, formatLimaTime } from "@quipu/backend/shared/dates";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { useState, useTransition } from "react";
import { ActivityIndicator, Pressable, SectionList, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "@/components/ui/empty-state";
import { ListRow } from "@/components/ui/list-row";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";

type ActivityPage = FunctionReturnType<typeof api.activity.list>;

/** The newest page, live, and the older ones that «Ver más» added, in one list: a day shared by two pages has one heading. */
export function ActivityList({ first, today }: { first: ActivityPage; today: string }) {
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
			contentContainerStyle={{
				flexGrow: 1,
				paddingBottom: insets.bottom + TAB_BAR_SPACE,
			}}
			sections={groupEventsByDay(events).map((group) => ({
				date: group.date,
				data: group.events,
			}))}
			keyExtractor={(event) => event.id}
			stickySectionHeadersEnabled={false}
			ListEmptyComponent={
				<EmptyState
					testID="activity-empty"
					title="Aún no hay actividad."
					line="Los cambios del espacio aparecerán aquí."
				/>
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
