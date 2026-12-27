// Inicio: what you can spend today, the cycle's cord, the envelopes and today's movements.
import { api } from "@quipu/backend/convex/_generated/api";
import { addDays, daysBetween } from "@quipu/backend/shared/format";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useNetworkState } from "expo-network";
import { type ErrorBoundaryProps, router } from "expo-router";
import { type ReactNode, useState } from "react";
import { type DimensionValue, ScrollView, Text, View } from "react-native";
import { conceptOf, type ListRow, MovementLine, MovementSheet } from "@/features/movements";
import { RegisterDock } from "@/features/register";
import { GoalNewSheet } from "@/features/savings";
import { ENVELOPE_LABELS, type Envelope } from "@/lib/budget";
import {
	Amount,
	Avatar,
	Bar,
	Chip,
	Dot,
	Empty,
	Eyebrow,
	LoadError,
	Loading,
	money,
	OfflinePill,
	RowName,
	RowSub,
	RowValue,
	Section,
	Sheet,
	Strong,
	Tap,
	TapRow,
	TextButton,
	useSheet,
} from "@/lib/ui";
import { reach } from "@/lib/reach";
import { useOpenCycle } from "@/lib/use-open-cycle";
import { ForecastCard } from "./forecast-card";

type Content = { k: "edit"; row: ListRow } | { k: "goal"; name: string };

export function HomeScreen() {
	const today = useOpenCycle();
	const profile = useQuery(api.profiles.myProfile);
	const home = useQuery(api.balances.getHome, today ? { today } : "skip");
	// The three newest: a movement never has a day after today, so today's come first.
	const list = useQuery(api.transactions.list, today ? { today, limit: 3 } : "skip");
	const savings = useQuery(api.goals.list);
	const { isConnected, isInternetReachable } = useNetworkState();
	const [suggest, setSuggest] = useState(true);
	const sheet = useSheet<Content>();
	const content = sheet.content;
	const firstName = profile?.name.split(" ")[0] ?? "";

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-[130px]">
				{profile ? (
					<View className="mb-[18px] h-11 flex-row items-center gap-2.5">
						<Avatar name={firstName} />
						<Text className="font-sans-semibold text-[15px] text-foreground">
							Hola, {firstName}
						</Text>
						{isConnected === false || isInternetReachable === false ? (
							<View className="ml-auto">
								<OfflinePill />
							</View>
						) : null}
					</View>
				) : null}
				{home && list && savings && today ? (
					<Cycle
						home={home}
						rows={list.rows.filter((row) => row.date === today)}
						day={daysBetween(home.startDate, today) + 1}
						freeCents={savings.freeCents}
						goalsCents={savings.goals.reduce((sum, goal) => sum + goal.savedCents, 0)}
						hasGoals={savings.goals.length > 0}
						onEdit={(row) => sheet.show({ k: "edit", row })}
						forecast={<ForecastCard today={today} payday={addDays(today, home.daysLeft)} />}
						suggestion={
							suggest && savings.goals.length === 0 ? (
								<View className="mt-[22px] rounded-[22px] bg-warm p-[18px]">
									<Text className="mb-3 font-display text-[19px] leading-6 text-foreground">
										¿Para qué quieres ahorrar?
									</Text>
									<View className="flex-row flex-wrap gap-2">
										{["Viaje", "Laptop", "Emergencias"].map((name) => (
											<Chip
												key={name}
												label={name}
												onPress={() => sheet.show({ k: "goal", name })}
											/>
										))}
									</View>
									<View className="mt-1.5 -mb-2.5">
										<TextButton
											label="Ahora no"
											tone="soft"
											start
											onPress={() => setSuggest(false)}
										/>
									</View>
								</View>
							) : null
						}
					/>
				) : (
					<Loading />
				)}
			</ScrollView>
			<RegisterDock />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall>
				{content?.k === "edit" ? (
					<MovementSheet key={sheet.key} row={content.row} onClose={sheet.close} />
				) : content?.k === "goal" ? (
					<GoalNewSheet key={sheet.key} name={content.name} onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

export function HomeErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tu inicio." retry={retry} />;
}

/** The numbers of Inicio, once they are all here. `day` is the day of the cycle, from 1. */
function Cycle({
	home,
	rows,
	day,
	freeCents,
	goalsCents,
	hasGoals,
	forecast,
	suggestion,
	onEdit,
}: {
	home: FunctionReturnType<typeof api.balances.getHome>;
	rows: ListRow[];
	day: number;
	freeCents: number;
	goalsCents: number;
	hasGoals: boolean;
	forecast: ReactNode;
	suggestion: ReactNode;
	onEdit: (row: ListRow) => void;
}) {
	const { daysLeft, overCents, assigned, spent } = home;
	const total = day + daysLeft - 1;
	const pace = { day, daysLeft };
	return (
		<>
			<Eyebrow>{overCents ? "Hoy te pasaste" : "Puedes gastar hoy"}</Eyebrow>
			<View className="mt-2.5">
				{/* «Hoy te pasaste» already says it is over: the amount shows by how much, without a sign. */}
				<Amount cents={overCents || home.leftCents} size={overCents ? "xlWarn" : "xl"} />
			</View>
			<Cord day={day} total={total} />
			<View className="flex-row justify-between">
				<Text className="font-sans text-[13.5px] text-muted-foreground">
					Día {day} de {total}
				</Text>
				<Text className="font-sans text-[13.5px] text-muted-foreground">
					{daysLeft === 1 ? "Queda 1 día" : `Quedan ${daysLeft} días`}
				</Text>
			</View>

			{forecast}
			{suggestion}

			<Section title="Sobres" />
			<EnvelopeRow
				envelope="needs"
				cents={home.needsCents}
				fraction={assigned.needsCents ? home.needsCents / assigned.needsCents : 0}
				sub={reach(home.needsCents, spent.needsCents, pace)}
			/>
			<EnvelopeRow
				envelope="wants"
				cents={home.wantsCents}
				fraction={assigned.wantsCents ? home.wantsCents / assigned.wantsCents : 0}
				sub={reach(home.wantsCents, spent.wantsCents, pace)}
			/>
			{/* Ahorro general: what is set aside this cycle and what was saved before without a goal. */}
			<EnvelopeRow
				envelope="savings"
				cents={home.savingsCents + freeCents}
				sub={hasGoals ? `Apartado · ${money(goalsCents)} en metas` : "Apartado"}
			/>

			<Section title="Hoy">
				{rows.length ? (
					<Tap
						className="-mr-3.5"
						box="h-9 justify-center rounded-full px-3.5"
						pressedBox="h-9 justify-center rounded-full bg-muted px-3.5"
						label="Ver todo"
						onPress={() => router.navigate("/movements")}
					>
						<Text className="font-sans-semibold text-sm text-foreground">Ver todo</Text>
					</Tap>
				) : null}
			</Section>
			{rows.map((row) => (
				<TapRow
					key={row.id}
					label={`${conceptOf(row)}, ${money(row.amountCents)}`}
					onPress={() => onEdit(row)}
				>
					<MovementLine row={row} />
				</TapRow>
			))}
			{rows.length === 0 ? (
				<Empty>
					Aún no anotas nada hoy. Toca <Strong>Hablar</Strong> y di, por ejemplo: «20 soles en
					almuerzo».
				</Empty>
			) : null}
		</>
	);
}

/** q-cord: the cycle as a cord with a knot per day. Past days are tied, today's is the clay one. */
function Cord({ day, total }: { day: number; total: number }) {
	// From the first knot to the last one. A cycle of one day has only the first.
	const at = (index: number): DimensionValue => `${(index / Math.max(1, total - 1)) * 100}%`;
	return (
		<View className="mt-[18px] mb-2 h-3.5" aria-hidden>
			<View className="absolute inset-x-[9px] inset-y-0 justify-center">
				<View className="h-[1.5px] bg-border" />
			</View>
			<View className="absolute inset-x-[9px] inset-y-0 justify-center">
				<View className="h-0.5 bg-foreground-soft" style={{ width: at(day - 1) }} />
			</View>
			<View className="absolute inset-x-[9px] inset-y-0">
				{Array.from({ length: total }, (_, index) => (
					<View
						key={index}
						className="absolute inset-y-0 -ml-[9px] w-[18px] items-center justify-center"
						style={{ left: at(index) }}
					>
						<View
							className={
								index < day - 1
									? "size-1.5 rounded-full bg-foreground-soft"
									: index === day - 1
										? "size-[18px] rounded-full border-[3px] border-background bg-primary"
										: "size-1 rounded-full bg-border"
							}
						/>
					</View>
				))}
			</View>
		</View>
	);
}

/** q-env: an envelope with its balance, how full it is and how long it lasts. */
function EnvelopeRow({
	envelope,
	cents,
	fraction,
	sub,
}: {
	envelope: Envelope;
	cents: number;
	fraction?: number;
	sub: string;
}) {
	return (
		<View className="gap-[9px] pt-3 pb-2.5">
			<View className="flex-row items-center justify-between gap-3">
				<View className="flex-row items-center gap-3">
					<Dot envelope={envelope} />
					<RowName>{ENVELOPE_LABELS[envelope]}</RowName>
				</View>
				<RowValue>{money(cents)}</RowValue>
			</View>
			{fraction === undefined ? null : <Bar envelope={envelope} fraction={fraction} />}
			<RowSub>{sub}</RowSub>
		</View>
	);
}
