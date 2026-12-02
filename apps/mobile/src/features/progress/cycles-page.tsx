import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { LayoutAnimationConfig } from "react-native-reanimated";
import { Button } from "@/components/ui/button";
import { LoadBoundary } from "@/components/ui/load-boundary";
import type { Space } from "@/features/household/space";
import { CycleRow } from "./cycle-row";
import { EmptyHistory } from "./empty-history";
import { LOAD_ERROR, type ProgressPage } from "./progress";
import { RowsSkeleton } from "./rows-skeleton";

// An empty page with more behind it is skipped on its own, at most this many in a row.
const MAX_EMPTY_SKIPS = 3;

type PageProps = { space: Space; today: string; first: boolean; skips: number };

/** A page of closed cycles after the first one, read from the `before` cursor. The first page comes with the streak, in one wait. */
function OlderPage({ before, ...props }: PageProps & { before: string }) {
	const [{ data: page }] = useSuspenseQueries({
		queries: [queryOptions(convexQuery(api.progress.list, { space: props.space, before }))],
	});
	return <CyclesPage page={page} {...props} />;
}

/**
 * One page of closed cycles; «Ver ciclos anteriores» mounts the next one from the `next` cursor.
 * `first`: nothing is listed above this page, so it carries the heading and the empty state.
 */
export function CyclesPage({
	page,
	space,
	today,
	first,
	skips,
}: PageProps & { page: ProgressPage }) {
	const [showNext, setShowNext] = useState(false);
	const { cycles, hidden, next } = page;

	if (cycles.length === 0 && next !== null && skips < MAX_EMPTY_SKIPS) {
		return <OlderPage space={space} today={today} before={next} first={first} skips={skips + 1} />;
	}
	if (cycles.length === 0 && next === null) {
		return first ? (
			<EmptyHistory hidden={hidden} space={space} />
		) : (
			<Text className="mt-4 text-[13px] text-muted-foreground">
				No hay más ciclos con actividad.
			</Text>
		);
	}

	const openId = first ? cycles.find(({ detail }) => detail.kind === "ok")?.id : undefined;
	const rows = (
		<>
			{/* The cycle open by default is there from the start: only opening and closing animate. */}
			<LayoutAnimationConfig skipEntering>
				{cycles.map((cycle) => (
					<CycleRow key={cycle.id} cycle={cycle} today={today} defaultOpen={cycle.id === openId} />
				))}
			</LayoutAnimationConfig>
			{next === null ? null : showNext ? (
				<LoadBoundary message={LOAD_ERROR} fallback={<RowsSkeleton />}>
					<OlderPage space={space} today={today} before={next} first={false} skips={0} />
				</LoadBoundary>
			) : (
				<View className="mt-4">
					<Button
						label="Ver ciclos anteriores"
						variant="secondary"
						onPress={() => setShowNext(true)}
					/>
				</View>
			)}
		</>
	);
	if (!first) return rows;

	return (
		<>
			{cycles.length > 0 && cycles[0].marginCents > 0 ? (
				<Text className="mt-2.5 text-[13px] text-muted-foreground">
					Lo que sobró ya está en tus sobres de este ciclo.
				</Text>
			) : null}
			<View testID="progress-history">
				<Text className="mt-[22px] text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
					Ciclos
				</Text>
				{rows}
			</View>
		</>
	);
}
