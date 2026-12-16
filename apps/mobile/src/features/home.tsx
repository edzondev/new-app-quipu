import { api } from "@quipu/backend/convex/_generated/api";
import { AMOUNT_KEYS, ENVELOPE_LABELS, formatCents } from "@quipu/backend/shared/budget";
import { isReserved } from "@quipu/backend/shared/commitments";
import { addDays, formatDay, formatDaysLeft, getLimaDate } from "@quipu/backend/shared/dates";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useContext, useEffect, useState } from "react";
import { AppState, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExpenseSheet } from "./expense";
import { ProfileName } from "./session";
import {
	Button,
	colors,
	envelopes,
	Failure,
	Hero,
	Icon,
	Loading,
	QueryBoundary,
	RoundButton,
	styles,
	track,
} from "./ui";

function Envelopes({ home }: { home: FunctionReturnType<typeof api.balances.getHome> }) {
	return (
		<>
			<Text style={[styles.label, { marginTop: 36, lineHeight: 28 }]}>Sobres</Text>
			{envelopes.map((envelope) => {
				const key = AMOUNT_KEYS[envelope];
				const balance = home[key],
					assigned = home.assigned[key];
				const percent = assigned > 0 ? Math.min(100, Math.max(0, (balance / assigned) * 100)) : 0;
				const color = colors[envelope];
				return (
					<View
						key={envelope}
						style={{
							paddingTop: 16,
							paddingBottom: 15,
							borderBottomWidth: envelope === "savings" ? 0 : 1,
							borderColor: "#E4DFD7",
						}}
					>
						<View style={styles.row}>
							<View style={[styles.dot, { backgroundColor: color }]} />
							<Text style={[styles.text, { flex: 1 }]}>{ENVELOPE_LABELS[envelope]}</Text>
							<Text style={styles.mono}>S/ {formatCents(balance)}</Text>
						</View>
						<View style={[styles.row, { gap: 14, marginTop: 10, minHeight: 17 }]}>
							<View style={{ height: 6, borderRadius: 3, backgroundColor: "#EEE8DE", flex: 1 }}>
								<View
									style={{
										height: 6,
										borderRadius: 3,
										backgroundColor: color,
										width: `${percent}%`,
									}}
								/>
							</View>
							{envelope === "savings" ? (
								<Text style={[styles.hint, { fontSize: 12, width: 128, textAlign: "right" }]}>
									Apartado
								</Text>
							) : (
								<View style={{ width: 128 }} />
							)}
						</View>
					</View>
				);
			})}
		</>
	);
}

function Budget({ today }: { today: string }) {
	const ensureOpen = useMutation(api.cycles.ensureOpen);
	const [day, setDay] = useState<string>();
	const [failed, setFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let active = true;
		ensureOpen({ space: "personal" }).then(
			() => {
				if (active) setDay(today);
			},
			() => {
				if (active) setFailed(true);
			},
		);
		return () => {
			active = false;
		};
	}, [today, ensureOpen, attempt]);
	const args = day === today ? { space: "personal" as const, today } : "skip";
	const home = useQuery(api.balances.getHome, args);
	const commitments = useQuery(api.commitments.list, args);
	const name = useContext(ProfileName);
	const { top, bottom } = useSafeAreaInsets();
	if (failed)
		return (
			<Failure
				retry={() => {
					setFailed(false);
					setAttempt(attempt + 1);
				}}
			/>
		);
	if (!home) return <Loading />;
	const pending = commitments?.items.filter((item) => isReserved(item.status)) ?? [];
	return (
		<ScrollView
			contentContainerStyle={{
				paddingHorizontal: 24,
				paddingTop: top + 4,
				paddingBottom: bottom + 168,
			}}
		>
			<View style={[styles.row, { minHeight: 56, gap: 12 }]}>
				<View
					style={[
						styles.center,
						{ width: 48, height: 48, borderRadius: 24, backgroundColor: track },
					]}
				>
					<Text style={[styles.text, { fontFamily: "Fraunces500", fontSize: 19 }]}>
						{name.slice(0, 1).toUpperCase()}
					</Text>
				</View>
				<Text style={[styles.text, { flex: 1 }]}>{name}</Text>
			</View>
			<View style={[styles.row, { marginTop: 28, gap: 10, marginBottom: 6 }]}>
				<Text style={styles.label}>Puedes gastar hoy</Text>
				<Icon name="info" size={15} />
			</View>
			<Hero cents={home.leftCents} />
			<Text style={[styles.hint, { fontSize: 13.5, marginTop: 12 }]}>
				Sin comprometer tu ciclo. {formatDaysLeft(home.daysLeft).replace(/^q/, "Q")}.
			</Text>
			<Envelopes home={home} />
			{pending.length > 0 && (
				<Text style={[styles.label, { marginTop: 28, lineHeight: 28 }]}>Por pagar</Text>
			)}
			{pending.map((item) => (
				<View key={item.id} style={[styles.row, { minHeight: 60 }]}>
					<View className="flex-1">
						<Text style={styles.text}>{item.name}</Text>
						<Text style={styles.hint}>
							{item.dueDate === addDays(today, 1) ? "Vence mañana" : formatDay(item.dueDate)}
						</Text>
					</View>
					<Text style={styles.mono}>S/ {formatCents(item.amountCents)}</Text>
				</View>
			))}
		</ScrollView>
	);
}

export function Home() {
	const [today, setToday] = useState(() => getLimaDate());
	const [sheet, setSheet] = useState<"voice" | "line" | null>(null);
	const { bottom } = useSafeAreaInsets();
	useEffect(() => {
		function refresh() {
			setToday(getLimaDate());
		}
		const timer = setInterval(refresh, 60000);
		const subscription = AppState.addEventListener("change", refresh);
		return () => {
			clearInterval(timer);
			subscription.remove();
		};
	}, []);
	return (
		<View className="flex-1">
			<QueryBoundary>
				<Budget today={today} />
			</QueryBoundary>
			<View style={[styles.row, { position: "absolute", right: 20, bottom: bottom + 92 }]}>
				<RoundButton
					raised
					title="Escribir en una línea"
					name="keyboard"
					onPress={() => setSheet("line")}
				/>
				<Button mic title="Hablar" onPress={() => setSheet("voice")} />
			</View>
			{sheet && <ExpenseSheet initial={sheet} close={() => setSheet(null)} />}
		</View>
	);
}
