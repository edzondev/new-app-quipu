// Inicio: what you can spend today, the cycle's cord, the envelopes, what is due and today's spends.
import { useNetworkState } from "expo-network";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { MovementLine, MovementSheet } from "@/features/movements";
import { RegisterDock } from "@/features/register";
import { GoalNewSheet } from "@/features/savings";
import { ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { payBill, setDemo, spendableToday, useDemo } from "@/lib/demo";
import {
	Amount,
	Avatar,
	Bar,
	Button,
	Chip,
	Dot,
	Empty,
	Eyebrow,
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

type Content = { k: "edit"; id: number } | { k: "goal"; name: string };

// What an envelope's balance reaches, at the prototype's daily pace.
const DAILY_CENTS = { needs: 4000, wants: 3500 };

function reach(cents: number, dailyCents: number, daysLeft: number) {
	if (cents <= 0) return "Sin saldo";
	const days = Math.floor(cents / dailyCents);
	if (days >= daysLeft) return "Alcanza todo el ciclo";
	return days === 1 ? "Alcanza 1 día" : `Alcanza ${days} días`;
}

export function HomeScreen() {
	const demo = useDemo();
	const { isConnected } = useNetworkState();
	const sheet = useSheet<Content>();
	const content = sheet.content;
	const canSpend = spendableToday(demo);
	const today = demo.movements.filter((m) => m.daysAgo === 0);
	const goalsTotal = demo.goals.reduce((sum, goal) => sum + goal.savedCents, 0);
	const allocated = (envelope: "needs" | "wants") =>
		(demo.incomeCents * demo.split[envelope]) / 100;

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-3.5 pb-[130px]">
				<View className="mb-[18px] h-11 flex-row items-center gap-2.5">
					<Avatar name={demo.name} />
					<Text className="font-sans-semibold text-[15px] text-foreground">Hola, {demo.name}</Text>
					{isConnected === false ? (
						<View className="ml-auto">
							<OfflinePill />
						</View>
					) : null}
				</View>
				<Eyebrow>{canSpend < 0 ? "Hoy te pasaste" : "Puedes gastar hoy"}</Eyebrow>
				<View className="mt-2.5">
					{/* «Hoy te pasaste» already says it is over: the amount shows by how much, without a sign. */}
					<Amount cents={Math.abs(canSpend)} size={canSpend < 0 ? "xlWarn" : "xl"} />
				</View>
				<Cord day={demo.cycleDay} />
				<View className="flex-row justify-between">
					<Text className="font-sans text-[13.5px] text-muted-foreground">
						Día {demo.cycleDay} de 30
					</Text>
					<Text className="font-sans text-[13.5px] text-muted-foreground">
						Quedan {demo.daysLeft} días
					</Text>
				</View>

				{demo.goals.length === 0 && !demo.suggestionOff ? (
					<View className="mt-[22px] rounded-[22px] bg-warm p-[18px]">
						<Text className="mb-3 font-display text-[19px] leading-6 text-foreground">
							¿Para qué quieres ahorrar?
						</Text>
						<View className="flex-row flex-wrap gap-2">
							{["Viaje", "Laptop", "Emergencias"].map((name) => (
								<Chip key={name} label={name} onPress={() => sheet.show({ k: "goal", name })} />
							))}
						</View>
						<View className="mt-1.5 -mb-2.5">
							<TextButton
								label="Ahora no"
								tone="soft"
								start
								onPress={() => setDemo({ suggestionOff: true })}
							/>
						</View>
					</View>
				) : null}

				<Section title="Sobres" />
				{ENVELOPES.map((envelope) => (
					<EnvelopeRow
						key={envelope}
						envelope={envelope}
						cents={demo.envelopes[envelope]}
						fraction={
							envelope === "savings" ? undefined : demo.envelopes[envelope] / allocated(envelope)
						}
						sub={
							envelope === "savings"
								? demo.goals.length
									? `Apartado · ${money(goalsTotal)} en metas`
									: "Apartado"
								: reach(demo.envelopes[envelope], DAILY_CENTS[envelope], demo.daysLeft)
						}
					/>
				))}

				{demo.bills.length ? <Section title="Por pagar" /> : null}
				{demo.bills.map((bill) => (
					<View
						key={bill.id}
						className="min-h-[60px] flex-row items-center justify-between gap-3 py-2.5"
					>
						<View className="min-w-0 flex-1 gap-1">
							<RowName>{bill.name}</RowName>
							<RowSub>
								{bill.due} · {money(bill.cents)}
							</RowSub>
						</View>
						<Button label="Pagar" variant="ghost-inline" onPress={() => payBill(bill.id)} />
					</View>
				))}

				<Section title="Hoy">
					{today.length ? (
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
				{today.slice(0, 3).map((movement) => (
					<TapRow
						key={movement.id}
						label={`${movement.concept}, ${money(movement.cents)}`}
						onPress={() => sheet.show({ k: "edit", id: movement.id })}
					>
						<MovementLine movement={movement} />
					</TapRow>
				))}
				{today.length === 0 ? (
					<Empty>
						Aún no anotas nada hoy. Toca <Strong>Hablar</Strong> y di, por ejemplo: «20 soles en
						almuerzo».
					</Empty>
				) : null}
			</ScrollView>
			<RegisterDock />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall>
				{content?.k === "edit" ? (
					<MovementSheet key={sheet.key} id={content.id} onClose={sheet.close} />
				) : content?.k === "goal" ? (
					<GoalNewSheet key={sheet.key} name={content.name} onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

/** q-cord: the cycle as a cord of 30 knots. Past days are tied, today's is the clay one. */
function Cord({ day }: { day: number }) {
	return (
		<View className="mt-[18px] mb-2 h-3.5 justify-center" aria-hidden>
			<View className="absolute inset-x-[9px] h-[1.5px] bg-border" />
			<View className="absolute inset-x-[9px]">
				<View
					className="h-0.5 bg-foreground-soft"
					style={{ width: `${((day - 1) / 29) * 100}%` }}
				/>
			</View>
			<View className="mx-[9px] flex-row justify-between">
				{Array.from({ length: 30 }, (_, index) => (
					// No width of their own: thirty knots as wide as today's do not fit on a phone.
					<View key={index} className="h-[18px] w-0 items-center justify-center">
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
