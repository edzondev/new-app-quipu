import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ErrorBoundaryProps } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { RegisterDock } from "@/features/register";
import { ENVELOPE_DOT, ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { useOpenCycle } from "@/lib/use-open-cycle";
import {
	AmountText,
	ErrorText,
	Eyebrow,
	LoadError,
	money,
	Row,
	RowDetail,
	RowValue,
} from "@/lib/ui";

const AMOUNT_KEYS: Record<Envelope, "needsCents" | "wantsCents" | "savingsCents"> = {
	needs: "needsCents",
	wants: "wantsCents",
	savings: "savingsCents",
};

/** I: what can be spent today, the days left and the three pockets. */
export function HomeScreen() {
	const today = useOpenCycle();
	const profile = useQuery(api.profiles.myProfile);
	const home = useQuery(api.balances.getHome, today ? { today } : "skip");
	const firstName = profile?.name.split(" ")[0] ?? "";

	return (
		<View className="flex-1 bg-background pt-safe">
			<ScrollView contentContainerClassName="px-6 pt-1 pb-28">
				<View className="h-12 flex-row items-center gap-2.5">
					<View className="size-[34px] items-center justify-center rounded-full bg-peach">
						<Text className="font-display-medium text-[15px] text-primary">
							{firstName.charAt(0).toUpperCase()}
						</Text>
					</View>
					<Text className="font-sans text-[15px] text-foreground">{firstName}</Text>
				</View>
				{home ? (
					<>
						<View className="mt-2 mb-1.5">
							<Eyebrow>Puedes gastar hoy</Eyebrow>
						</View>
						<AmountText cents={home.leftCents} size="hero" />
						<Text className="mt-2.5 font-sans text-[13.5px] text-muted-foreground">
							{home.daysLeft === 1
								? "Queda 1 día del ciclo"
								: `Quedan ${home.daysLeft} días del ciclo`}
						</Text>
						<View className="mt-6.5 mb-1">
							<Eyebrow>Sobres</Eyebrow>
						</View>
						{ENVELOPES.map((envelope) => {
							const cents = home[AMOUNT_KEYS[envelope]];
							return (
								<View key={envelope}>
									<Row
										name={ENVELOPE_LABELS[envelope]}
										detail={
											<>
												<View className={ENVELOPE_DOT[envelope]} />
												<RowDetail>de {money(home.assigned[AMOUNT_KEYS[envelope]])}</RowDetail>
											</>
										}
										value={<RowValue>{money(Math.max(0, cents))}</RowValue>}
									/>
									{cents < 0 ? <ErrorText>Te pasaste por {money(-cents)}</ErrorText> : null}
								</View>
							);
						})}
					</>
				) : null}
			</ScrollView>
			<RegisterDock />
		</View>
	);
}

export function HomeErrorBoundary({ retry }: ErrorBoundaryProps) {
	return <LoadError message="No pudimos cargar tu inicio." retry={retry} />;
}
