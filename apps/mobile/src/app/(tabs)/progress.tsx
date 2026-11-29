import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import {
	AMOUNT_KEYS,
	type Envelope,
	ENVELOPE_LABELS,
	wholeSoles,
} from "@quipu/backend/shared/budget";
import { formatPastDay } from "@quipu/backend/shared/dates";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { ExpandChevron } from "@/components/ui/expand-chevron";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { EmptyHousehold } from "@/features/household/empty-household";
import { useSpace } from "@/features/household/space-context";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { enter, exit, layout } from "@/lib/motion";

type MarginTone = "default" | "over" | "muted";

function cycleTitle(startDate: string, endDate: string, today: string) {
	return `${formatPastDay(startDate, today)} – ${formatPastDay(endDate, today)}`;
}

function marginText(marginCents: number): { text: string; tone: MarginTone } {
	if (marginCents > 0) return { text: `Sobró S/ ${wholeSoles(marginCents)}`, tone: "default" };
	if (marginCents < 0) {
		return { text: `Te pasaste por S/ ${wholeSoles(-marginCents)}`, tone: "over" };
	}
	return { text: "Cerraste sin sobrante", tone: "muted" };
}

function leftText(cents: number) {
	return cents < 0
		? { text: `Exceso S/ ${wholeSoles(-cents)}`, over: true }
		: { text: `Sobró S/ ${wholeSoles(cents)}`, over: false };
}

type Space = "personal" | "household";
type Page = FunctionReturnType<typeof api.progress.list>;
type Cycle = Page["cycles"][number];

const MARGIN_TEXT = {
	default: "text-foreground",
	over: "text-warning-foreground",
	muted: "text-muted-foreground",
} as const satisfies Record<MarginTone, string>;

const SPENDABLE = ["needs", "wants"] as const;

function Summary({ cycle, today, icon }: { cycle: Cycle; today: string; icon: ReactNode }) {
	const margin = marginText(cycle.marginCents);

	return (
		<View className="min-h-11 flex-row items-center justify-between gap-2.5">
			<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
				<View
					className={`size-2 shrink-0 rounded-full ${cycle.marginCents < 0 ? "bg-warning" : "bg-envelope-savings"}`}
				/>
				<Text
					className="min-w-0 flex-1 text-[15px] font-semibold text-foreground"
					numberOfLines={1}
				>
					{cycleTitle(cycle.startDate, cycle.endDate, today)}
				</Text>
			</View>
			<Text className={`shrink-0 text-sm ${MARGIN_TEXT[margin.tone]}`}>{margin.text}</Text>
			{icon}
		</View>
	);
}

function Line({
	envelope,
	detail,
	result,
	over,
}: {
	envelope: Envelope;
	detail: string;
	result: string;
	over: boolean;
}) {
	return (
		<View className="flex-row items-center justify-between gap-2.5 py-1.5">
			<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
				<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[envelope]}`} />
				<View className="min-w-0 flex-1">
					<Text className="text-sm text-foreground" numberOfLines={1}>
						{ENVELOPE_LABELS[envelope]}
					</Text>
					<Text className="font-mono text-xs text-muted-foreground" numberOfLines={1}>
						{detail}
					</Text>
				</View>
			</View>
			<Text
				className={`shrink-0 font-mono text-[13px] ${over ? "text-warning-foreground" : "text-foreground"}`}
			>
				{result}
			</Text>
		</View>
	);
}

function CycleRow({
	cycle,
	today,
	defaultOpen,
}: {
	cycle: Cycle;
	today: string;
	defaultOpen: boolean;
}) {
	const [open, setOpen] = useState(defaultOpen);
	const { detail } = cycle;

	if (detail.kind === "unavailable") {
		return (
			<Animated.View layout={layout} className="border-b border-border">
				<Summary cycle={cycle} today={today} icon={null} />
				<Text className="pb-3 pl-5 text-[13px] text-muted-foreground">
					Detalle no disponible para este ciclo
				</Text>
			</Animated.View>
		);
	}

	return (
		<Animated.View layout={layout} className="border-b border-border">
			<Pressable
				accessibilityRole="button"
				accessibilityState={{ expanded: open }}
				onPress={() => setOpen(!open)}
				className="active:opacity-60"
			>
				<Summary cycle={cycle} today={today} icon={<ExpandChevron open={open} />} />
			</Pressable>
			{open ? (
				<Animated.View entering={enter} exiting={exit} className="pb-3 pl-5">
					{SPENDABLE.map((envelope) => {
						const key = AMOUNT_KEYS[envelope];
						const left = leftText(cycle.left[key]);
						return (
							<Line
								key={envelope}
								envelope={envelope}
								detail={`Gastado S/ ${wholeSoles(detail.spent[key])}`}
								result={left.text}
								over={left.over}
							/>
						);
					})}
					{detail.fundedCents > 0 ? (
						<Line
							envelope="savings"
							detail={`Pasó a tu fondo S/ ${wholeSoles(detail.fundedCents)}`}
							result="Guardado"
							over={false}
						/>
					) : null}
				</Animated.View>
			) : null}
		</Animated.View>
	);
}

function Title() {
	return <Text className="text-3xl font-semibold text-foreground">Progreso</Text>;
}

function Streak({ streak, exact }: { streak: number; exact: boolean }) {
	if (streak === 0) {
		return (
			<Text className="mt-3.5 text-[13px] text-muted-foreground">
				Todavía no tienes ciclos seguidos sin quedarte sin margen
			</Text>
		);
	}

	return (
		<View className="mt-3.5 flex-row items-baseline gap-2.5">
			{exact ? null : <Text className="text-xs text-muted-foreground">Al menos</Text>}
			<Text className="font-mono text-[56px] leading-none text-foreground">{streak}</Text>
			<View className="shrink">
				<Text className="text-[15px] font-semibold text-foreground">
					{streak === 1 ? "ciclo seguido" : "ciclos seguidos"}
				</Text>
				<Text className="text-[15px] font-semibold text-foreground">sin quedarte sin margen</Text>
			</View>
		</View>
	);
}

function RowsSkeleton() {
	return (
		<View accessibilityLabel="Cargando" accessibilityState={{ busy: true }} className="gap-3 pt-6">
			<Skeleton className="h-11" />
			<Skeleton className="h-11" />
			<Skeleton className="h-11" />
		</View>
	);
}

function EmptyHistory({ hidden }: { hidden: number }) {
	return (
		<View testID="progress-empty" className="flex-1 justify-center">
			{hidden > 0 ? (
				<Text className="text-[26px] leading-tight font-semibold text-foreground">
					Aún no hay ciclos con actividad para mostrar
				</Text>
			) : (
				<>
					<Text className="text-[26px] leading-tight font-semibold text-foreground">
						Aún no cierras un ciclo.
					</Text>
					<Text className="mt-2.5 text-sm text-muted-foreground">Tu historial aparecerá aquí.</Text>
				</>
			)}
		</View>
	);
}

const LOAD_ERROR = "No pudimos cargar tu progreso.";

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
function CyclesPage({ page, space, today, first, skips }: PageProps & { page: Page }) {
	const [showNext, setShowNext] = useState(false);
	const { cycles, hidden, next } = page;

	if (cycles.length === 0 && next !== null && skips < MAX_EMPTY_SKIPS) {
		return <OlderPage space={space} today={today} before={next} first={first} skips={skips + 1} />;
	}
	if (cycles.length === 0 && next === null) {
		return first ? (
			<EmptyHistory hidden={hidden} />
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

/** Progreso's data. Today's cycle is opened first, so a cycle that just ended is already in the list. */
function ProgressBody({ space, today }: { space: Space; today: string }) {
	useEnsureOpen(space, today);
	const [{ data: streak }, { data: page }] = useSuspenseQueries({
		queries: [
			queryOptions(convexQuery(api.progress.streak, { space })),
			queryOptions(convexQuery(api.progress.list, { space })),
		],
	});

	return (
		<>
			{streak.hasActive ? (
				<View testID="progress-streak">
					<Streak streak={streak.streak} exact={streak.exact} />
				</View>
			) : null}
			<CyclesPage page={page} space={space} today={today} first skips={0} />
		</>
	);
}

export default function ProgressScreen() {
	const insets = useSafeAreaInsets();
	const { space, needsHousehold } = useSpace();
	const today = useLimaDate();

	return (
		<ScrollView
			className="flex-1 bg-background"
			contentContainerClassName="grow px-6"
			contentContainerStyle={{
				paddingTop: insets.top + 22,
				paddingBottom: insets.bottom + TAB_BAR_SPACE,
			}}
		>
			<Title />
			{needsHousehold ? (
				<EmptyHousehold />
			) : (
				// key: another space starts again from its first page.
				<LoadBoundary key={space} message={LOAD_ERROR} fallback={<RowsSkeleton />}>
					<ProgressBody space={space} today={today} />
				</LoadBoundary>
			)}
		</ScrollView>
	);
}
