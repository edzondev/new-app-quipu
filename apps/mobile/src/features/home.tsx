import { api } from "@quipu/backend/convex/_generated/api";
import { AMOUNT_KEYS, ENVELOPE_LABELS, formatCents } from "@quipu/backend/shared/budget";
import { formatDaysLeft, getLimaDate } from "@quipu/backend/shared/dates";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useContext, useEffect, useState } from "react";
import { AppState, ScrollView, Text, View } from "react-native";
import { ScopedVariables } from "uniwind";
import { ExpenseSheet } from "./expense";
import { ProfileName } from "./session";
import { Button, envelopes, Failure, Hero, Icon, Loading, QueryBoundary, RoundButton } from "./ui";

const fills = {
	needs: "bg-envelope-needs",
	wants: "bg-envelope-wants",
	savings: "bg-envelope-savings",
};
const label = "font-[Manrope700] text-[11px] text-muted-foreground tracking-[1.54px] uppercase";
const text = "font-[Manrope600] text-[15.5px] text-foreground flex-1";
function Envelopes({ home }: { home: FunctionReturnType<typeof api.balances.getHome> }) {
	return (
		<>
			<Text className={label + " mt-9 leading-7"}>Sobres</Text>
			{envelopes.map((envelope) => {
				const key = AMOUNT_KEYS[envelope];
				const balance = home[key],
					assigned = home.assigned[key];
				const percent = assigned > 0 ? Math.min(100, Math.max(0, (balance / assigned) * 100)) : 0;
				const color = fills[envelope];
				return (
					<View
						key={envelope}
						className={"pt-4 pb-[15px] border-border " + (envelope === "savings" ? "" : "border-b")}
					>
						<View className="flex-row items-center gap-2.5">
							<View className={"size-2 rounded-full " + color} />
							<Text className={text}>{ENVELOPE_LABELS[envelope]}</Text>
							<Text className="font-[IBMPlexMono400] text-[15.5px] text-foreground">
								S/ {formatCents(balance)}
							</Text>
						</View>
						<View className="flex-row items-center gap-[14px] mt-2.5 min-h-[17px]">
							<View className="h-1.5 rounded-full bg-secondary flex-1">
								<ScopedVariables variables={{ "--fill": percent + "%" }}>
									<View className={"h-1.5 rounded-full w-[var(--fill)] " + color} />
								</ScopedVariables>
							</View>
							{envelope === "savings" ? (
								<Text className="font-[Manrope500] text-muted-foreground text-xs w-32 text-right">
									Apartado
								</Text>
							) : (
								<View className="w-32" />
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
		ensureOpen({}).then(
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
	const args = day === today ? { today } : "skip";
	const home = useQuery(api.balances.getHome, args);
	const name = useContext(ProfileName);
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
	return (
		<ScrollView contentContainerClassName="px-6 pt-safe-offset-1 pb-safe-offset-[168px]">
			<View className="flex-row items-center min-h-14 gap-3">
				<View className="items-center justify-center size-12 rounded-full bg-secondary">
					<Text className="font-[Fraunces500] text-[19px] text-foreground">
						{name.slice(0, 1).toUpperCase()}
					</Text>
				</View>
				<Text className={text}>{name}</Text>
			</View>
			<View className="flex-row items-center mt-7 gap-2.5 mb-1.5">
				<Text className={label}>Puedes gastar hoy</Text>
				<Icon name="info" size={15} />
			</View>
			<Hero cents={home.leftCents} />
			<Text className="text-muted-foreground font-[Manrope500] text-[13.5px] mt-3 leading-5">
				Sin comprometer tu ciclo. {formatDaysLeft(home.daysLeft).replace(/^q/, "Q")}.
			</Text>
			<Envelopes home={home} />
		</ScrollView>
	);
}

export function Home() {
	const [today, setToday] = useState(() => getLimaDate());
	const [sheet, setSheet] = useState<"voice" | "line" | null>(null);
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
			<View className="flex-row items-center gap-2.5 absolute right-5 bottom-safe-offset-[92px]">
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
