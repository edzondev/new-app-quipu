import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { AMOUNT_KEYS, ENVELOPE_LABELS, formatCents } from "@quipu/backend/shared/budget";
import { closeNoticeText, householdCloseNoticeText } from "@quipu/backend/shared/close-notice";
import { daysBetween, formatDay, formatDaysLeft, formatRange } from "@quipu/backend/shared/dates";
import { queryOptions, useMutation, useQuery, useSuspenseQueries } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Lock from "reicon-react-native/icons/Lock";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { Notice } from "@/components/ui/notice";
import { SectionLabel } from "@/components/ui/section-label";
import { Segmented } from "@/components/ui/segmented";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { EmptyCycle, EmptyPersonal } from "@/features/home/empty-states";
import { HomeLoading, HomeSkeleton } from "@/features/home/home-skeleton";
import { freeCents, todaySpendSummary } from "@/features/home/today-spend";
import { EmptyHousehold } from "@/features/household/empty-household";
import { DEFAULT_SPACE_NAME } from "@/features/household/invite";
import { InviteBlock } from "@/features/household/invite-block";
import { useSpace } from "@/features/household/space-context";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { WelcomeModal } from "@/features/onboarding/welcome-modal";
import { PlusSheet } from "@/features/plus/plus-sheet";
import { ENVELOPE_DOT } from "@/lib/envelope-dot";
import { enter } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";

/** How full an envelope's bar is: what's left of what was assigned, from 0 to 100. */
function envelopeFillPercent(leftCents: number, assignedCents: number) {
	if (assignedCents <= 0) return 0;
	return Math.min(100, Math.max(0, (leftCents / assignedCents) * 100));
}

type Home = FunctionReturnType<typeof api.balances.getHome>;

const ORDER = ["needs", "wants", "savings"] as const;

function Envelopes({ home }: { home: Home }) {
	return (
		<View>
			<SectionLabel>Sobres</SectionLabel>
			{ORDER.map((envelope) => {
				const key = AMOUNT_KEYS[envelope];
				const cents = home[key];
				const fill = envelopeFillPercent(cents, home.assigned[key]);
				return (
					<View
						key={envelope}
						testID={`home-envelope-${envelope}`}
						className="border-b border-border py-3"
					>
						<View className="flex-row items-baseline justify-between gap-2.5">
							<View className="min-w-0 flex-1 flex-row items-center gap-2.5">
								<View className={`size-2 shrink-0 rounded-full ${ENVELOPE_DOT[envelope]}`} />
								<Text
									className="shrink text-[15px] font-semibold text-foreground"
									numberOfLines={1}
								>
									{ENVELOPE_LABELS[envelope]}
								</Text>
							</View>
							<Text className="shrink-0 font-mono text-[15px] text-foreground">
								S/ {formatCents(Math.max(0, cents))}
							</Text>
						</View>
						<View className="mt-[9px] flex-row items-center gap-3">
							<View className="h-[5px] flex-1 overflow-hidden rounded-full bg-muted">
								<View
									className={`h-full rounded-full ${ENVELOPE_DOT[envelope]}`}
									style={{ width: `${fill}%` }}
								/>
							</View>
							<Text className="w-[122px] text-right text-xs text-muted-foreground">
								{envelope === "savings" ? "Apartado" : ""}
							</Text>
						</View>
					</View>
				);
			})}
		</View>
	);
}

const SIZES = {
	lg: {
		currency: "mt-2.5 text-2xl",
		number: "text-[80px]",
		decimals: "mt-2 text-[36px]",
	},
	md: {
		currency: "mt-1.5 text-xl",
		number: "text-[56px]",
		decimals: "mt-1.5 text-[26px]",
	},
} as const;

function DayNumber({
	whole,
	decimals,
	over = false,
	size = "lg",
	testID,
}: {
	whole: string;
	decimals: string;
	over?: boolean;
	size?: keyof typeof SIZES;
	testID?: string;
}) {
	const classes = SIZES[size];

	return (
		<View
			accessible
			accessibilityLabel={`S/ ${whole}.${decimals}`}
			testID={testID}
			className="flex-row items-start gap-1"
		>
			<Text className={`font-mono text-muted-foreground ${classes.currency}`}>S/</Text>
			<Text
				className={`font-mono leading-none tracking-tight ${classes.number} ${over ? "text-warning-foreground" : "text-foreground"}`}
			>
				{whole}
			</Text>
			<Text
				className={`font-mono leading-none tracking-tight text-muted-foreground ${classes.decimals}`}
			>
				.{decimals}
			</Text>
		</View>
	);
}

type CommitmentList = FunctionReturnType<typeof api.commitments.list>;
type Item = CommitmentList["items"][number];

function isDueSoon(item: Item) {
	return item.status === "upcoming" || item.status === "overdue";
}

function dueLabel(dueDate: string, today: string) {
	const days = daysBetween(today, dueDate);
	if (days < 0) return days === -1 ? "Venció ayer" : `Venció hace ${-days} días`;
	if (days === 0) return "Vence hoy";
	if (days === 1) return "Vence mañana";
	return `Vence en ${days} días`;
}

function DueSoon({ items, today }: { items: Item[]; today: string }) {
	const dueSoon = items.filter(isDueSoon);
	if (dueSoon.length === 0) return null;

	return (
		<View testID="home-due-section" className="mt-[18px]">
			<SectionLabel>Por pagar</SectionLabel>
			{dueSoon.map((item, index) => (
				<View
					key={item.id}
					testID={`home-due-item-${item.id}`}
					className={`min-h-14 flex-row items-center justify-between gap-3 py-3 ${index < dueSoon.length - 1 ? "border-b border-border" : ""}`}
				>
					<View className="min-w-0 flex-1">
						<Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
							{item.name}
						</Text>
						<Text className="mt-0.5 text-[12.5px] text-muted-foreground">
							{dueLabel(item.dueDate, today)}
						</Text>
					</View>
					<Text className="shrink-0 font-mono text-[15px] text-foreground">
						S/ {formatCents(item.amountCents)}
					</Text>
				</View>
			))}
		</View>
	);
}

function Line({
	label,
	value,
	strong = false,
	testID,
}: {
	label: string;
	value: string;
	strong?: boolean;
	testID?: string;
}) {
	return (
		<View
			testID={testID}
			className={`flex-row items-baseline justify-between gap-3 py-2 ${strong ? "border-t border-border" : ""}`}
		>
			<Text
				className={`min-w-0 flex-1 text-[15px] ${strong ? "font-semibold text-foreground" : "text-muted-foreground"}`}
			>
				{label}
			</Text>
			<Text className="shrink-0 font-mono text-[15px] text-foreground">{value}</Text>
		</View>
	);
}

/** C6: the day number is the free money divided by the days left, counting today. */
function FormulaSheet({
	home,
	together,
	isPresented,
	onDismiss,
}: {
	home: Home;
	together: boolean;
	isPresented: boolean;
	onDismiss: () => void;
}) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<SheetHeader title="Cómo se calcula" />
			<Text className="mt-1 text-sm leading-5 text-muted-foreground">
				Lo libre, dividido entre los días que faltan para el cierre.
			</Text>
			<View className="mt-4">
				<Line
					label="Libre en Necesidades + Gustos"
					value={`S/ ${formatCents(freeCents(home))}`}
					testID="home-formula-free"
				/>
				<Line
					label={`÷ días hasta el cierre (${formatDay(home.endDate)})`}
					value={String(home.daysLeft)}
					testID="home-formula-days"
				/>
				<Line
					label={together ? "= pueden gastar hoy" : "= puedes gastar hoy"}
					value={`S/ ${formatCents(home.dailyCents)}`}
					strong
					testID="home-formula-daily"
				/>
			</View>
			<Text className="mt-3 text-[13px] leading-[19px] text-muted-foreground">
				Lo libre ya no incluye tus compromisos por pagar ni tu ahorro.
			</Text>
			<View className="mt-5">
				<Button label="Entendido" testID="home-formula-close" onPress={onDismiss} />
			</View>
		</BottomSheet>
	);
}

/** Inicio of a space with its cycle. `together`: Nuestro espacio (C4); `children` go under the day number. */
function SpaceHome({
	home,
	items,
	today,
	together = false,
	children,
}: {
	home: Home;
	items: CommitmentList["items"];
	today: string;
	together?: boolean;
	children?: ReactNode;
}) {
	const [formulaOpen, setFormulaOpen] = useState(false);

	// Nuestro espacio shows its number (S/ 0.00) even with no income, like the web.
	if (home.empty && !together)
		return (
			<EmptyCycle
				startDate={home.startDate}
				endDate={home.endDate}
				planIncomeCents={home.planIncomeCents}
			/>
		);

	const hero = todaySpendSummary(home, together);
	const daysLeft = formatDaysLeft(home.daysLeft);
	const daysLeftLabel = `${daysLeft.charAt(0).toUpperCase()}${daysLeft.slice(1)}`;
	const subtitle = together
		? `${daysLeftLabel} · ciclo ${formatRange(home.startDate, home.endDate)}.`
		: hero.daily
			? `Sin comprometer tu ciclo. ${daysLeftLabel}.`
			: daysLeftLabel;

	return (
		<>
			<View className="mt-[22px] flex-row items-center gap-2">
				<SectionLabel testID="home-daily-label">{hero.label}</SectionLabel>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Cómo se calcula"
					testID="home-formula-open"
					hitSlop={12}
					onPress={() => setFormulaOpen(true)}
					className="size-6 items-center justify-center rounded-full border-[1.5px] border-input active:opacity-60"
				>
					<Text className="text-xs font-bold text-muted-foreground">i</Text>
				</Pressable>
			</View>
			<View className="mt-2">
				<DayNumber
					whole={hero.whole}
					decimals={hero.decimals}
					over={hero.over}
					testID="home-daily-amount"
				/>
			</View>
			<Text className="mt-2.5 text-[13px] text-muted-foreground">{subtitle}</Text>
			{children}

			<View className="mt-[22px]">
				<Envelopes home={home} />
			</View>

			<DueSoon items={items} today={today} />

			<FormulaSheet
				home={home}
				together={together}
				isPresented={formulaOpen}
				onDismiss={() => setFormulaOpen(false)}
			/>
		</>
	);
}

const SPACES = ["personal", "household"] as const;

function HomeHeader({ name, spaceName }: { name: string; spaceName: string }) {
	const { space, setSpace } = useSpace();

	return (
		<View className="min-h-12 flex-row items-center justify-between gap-3">
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="Abrir Ajustes"
				onPress={() => router.push("/settings")}
				className="max-w-[35%] min-w-0 shrink flex-row items-center gap-2.5 active:opacity-60"
			>
				<Avatar name={name} />
				<Text className="shrink text-[15px] font-semibold text-foreground" numberOfLines={1}>
					{name}
				</Text>
			</Pressable>
			{/* Always there: without a household, «Nuestro espacio» is where it gets created (J1). */}
			<View className="min-w-0 shrink">
				<Segmented
					size="sm"
					options={["Personal", spaceName]}
					selectedIndex={SPACES.indexOf(space)}
					onChange={(index) => setSpace(SPACES[index])}
				/>
			</View>
		</View>
	);
}

type Closed = NonNullable<FunctionReturnType<typeof api.cycles.getUnseenClosed>>;

/**
 * The cycle that closed since the last visit (J16a/b in Nuestro espacio). «X» marks it seen; «Ver en
 * Progreso» leaves it for later.
 */
function CloseNotice({ closed, together = false }: { closed: Closed; together?: boolean }) {
	const markSeen = useMutation({ mutationFn: useConvexMutation(api.cycles.markClosedSeen) });
	const short = together ? closed.shortfallCents > 0 : closed.carriedCents < 0;

	return (
		<View testID={together ? "household-close-notice" : undefined} className="mt-4">
			<Notice
				tone={short ? "warning" : "primary"}
				onDismiss={() => markSeen.mutate({ cycleId: closed.cycleId })}
				action={{ label: "Ver en Progreso", onPress: () => router.navigate("/progress") }}
			>
				{together ? householdCloseNoticeText(closed) : closeNoticeText(closed)}
			</Notice>
		</View>
	);
}

/** Inicio's personal content. Its data lives here, so a failure remounts only this part. */
function PersonalBody({ today }: { today: string }) {
	useEnsureOpen("personal", today);
	// Not suspended: if it fails there is just no notice, and Inicio loads as usual.
	const { data: closed } = useQuery(convexQuery(api.cycles.getUnseenClosed, { space: "personal" }));
	const [{ data: home }, { data: commitments }] = useSuspenseQueries({
		queries: [
			queryOptions(convexQuery(api.balances.getHome, { space: "personal", today })),
			queryOptions(convexQuery(api.commitments.list, { space: "personal", today })),
		],
	});

	// The skeleton leaves at once: fading it out would keep both in the layout for a moment.
	return (
		<Animated.View entering={enter}>
			{closed ? <CloseNotice closed={closed} /> : null}
			<SpaceHome home={home} items={commitments.items} today={today} />
		</Animated.View>
	);
}

type Household = NonNullable<FunctionReturnType<typeof api.household.get>>;

/** J17: the household's Plus lapsed, so it can be read but not written. */
function ReadOnlyBar({ plus }: { plus: Household["plus"] }) {
	const foreground = useThemeColor("--color-foreground");

	return (
		<View
			testID="household-readonly-bar"
			className="mt-4 gap-2.5 rounded-[18px] bg-muted px-3.5 py-3"
		>
			<View className="flex-row items-start gap-2.5">
				<View className="mt-0.5 shrink-0">
					<Lock size={18} color={foreground} />
				</View>
				<Text className="min-w-0 flex-1 text-[13px] leading-[19.5px] text-foreground">
					{plus.payerName === null ? null : (
						<Text className="font-semibold">{`El Plus de ${plus.payerName} venció. `}</Text>
					)}
					Pueden ver todo, pero no anotar.
				</Text>
			</View>
			<Button
				label={plus.payerIsMe ? "Renovar" : "Pagar yo"}
				testID="household-readonly-cta"
				onPress={() => router.push("/plus?feature=space")}
			/>
		</View>
	);
}

/** What the other did that this person has not closed: they left, or took money from the fund. */
function HouseholdNotices({ household }: { household: Household }) {
	const { readOnly } = useSpace();
	const dismissLeft = useMutation({
		mutationFn: useConvexMutation(api.household.dismissPartnerLeft),
	});
	const dismissWithdrawal = useMutation({
		mutationFn: useConvexMutation(api.household.dismissWithdrawalNotice),
	});
	const { partnerLeft, withdrawalNotice } = household;

	return (
		<>
			{readOnly ? <ReadOnlyBar plus={household.plus} /> : null}
			{partnerLeft ? (
				<View testID="household-partner-left-banner" className="mt-4">
					<Notice onDismiss={() => dismissLeft.mutate({})}>
						{`${partnerLeft} salió de Nuestro espacio.`}
					</Notice>
				</View>
			) : null}
			{withdrawalNotice ? (
				<View testID="household-withdrawal-banner" className="mt-4">
					<Notice onDismiss={() => dismissWithdrawal.mutate({})}>
						{`${withdrawalNotice.name} retiró S/ ${formatCents(withdrawalNotice.amountCents)} del fondo.`}
					</Notice>
				</View>
			) : null}
		</>
	);
}

/** Inicio of Nuestro espacio once both are in (C4). Its data lives here, so a failure remounts only this part. */
function HouseholdHome({ today, partnerName }: { today: string; partnerName: string }) {
	useEnsureOpen("household", today);
	// Not suspended: if it fails there is just no notice, and Inicio loads as usual.
	const { data: closed } = useQuery(
		convexQuery(api.cycles.getUnseenClosed, { space: "household" }),
	);
	const [{ data: home }, { data: commitments }, { data: contributions }] = useSuspenseQueries({
		queries: [
			queryOptions(convexQuery(api.balances.getHome, { space: "household", today })),
			queryOptions(convexQuery(api.commitments.list, { space: "household", today })),
			queryOptions(convexQuery(api.household.contributions, { today })),
		],
	});

	return (
		<Animated.View entering={enter}>
			{closed ? <CloseNotice closed={closed} together /> : null}
			<SpaceHome home={home} items={commitments.items} today={today} together>
				<Text testID="household-contributions" className="mt-2.5 text-[13px] text-muted-foreground">
					{`Aportes del ciclo · Tú S/ ${formatCents(contributions.mineCents)} · ${partnerName} S/ ${formatCents(contributions.partnerCents)}`}
				</Text>
			</SpaceHome>
		</Animated.View>
	);
}

/** Inicio's Nuestro espacio: its notices, then waiting for the partner (J3) or the space itself. */
function HouseholdBody({
	household,
	name,
	today,
}: {
	household: Household | null | undefined;
	name: string;
	today: string;
}) {
	// Null only for a moment after leaving: the space goes back to Personal.
	if (!household) return <HomeSkeleton />;

	return (
		<View>
			<HouseholdNotices household={household} />
			{household.partnerName === null ? (
				<View className="mt-6">
					<InviteBlock household={household} name={name} />
				</View>
			) : (
				<LoadBoundary message="No pudimos cargar tu inicio." fallback={<HomeSkeleton />}>
					<HouseholdHome today={today} partnerName={household.partnerName} />
				</LoadBoundary>
			)}
		</View>
	);
}

export default function HomeScreen() {
	const insets = useSafeAreaInsets();
	const { space, needsHousehold } = useSpace();
	const today = useLimaDate();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const { data: household } = useQuery(convexQuery(api.household.get, {}));
	const markWelcomeSeen = useMutation({
		mutationFn: useConvexMutation(api.profiles.markWelcomeSeen),
	});
	const [plansOpen, setPlansOpen] = useState(false);
	const closeWelcome = () => markWelcomeSeen.mutate({});

	if (!profile) return <HomeLoading />;

	return (
		<View testID="home-screen" className="flex-1 bg-background">
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6"
				contentContainerStyle={{
					paddingTop: insets.top + 12,
					paddingBottom: insets.bottom + TAB_BAR_SPACE,
				}}
			>
				<HomeHeader name={profile.name} spaceName={household?.name ?? DEFAULT_SPACE_NAME} />

				{needsHousehold ? (
					<EmptyHousehold />
				) : space === "household" ? (
					<HouseholdBody household={household} name={profile.name} today={today} />
				) : !profile.plan ? (
					<EmptyPersonal />
				) : (
					<LoadBoundary message="No pudimos cargar tu inicio." fallback={<HomeSkeleton />}>
						<PersonalBody today={today} />
					</LoadBoundary>
				)}
			</ScrollView>

			<WelcomeModal
				visible={!profile.welcomeSeen}
				name={profile.name}
				onClose={closeWelcome}
				onSeePlus={() => {
					closeWelcome();
					setPlansOpen(true);
				}}
			/>
			<PlusSheet isPresented={plansOpen} onDismiss={() => setPlansOpen(false)} />
		</View>
	);
}
