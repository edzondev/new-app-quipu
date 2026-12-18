// Configuración: what you earn and what you have today, said or typed, then Tu reparto.
// With test data: the voice always hears «gano dos mil quinientos y hoy tengo ochocientos».
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { DockButtons, VoiceListening } from "@/features/register";
import { parseCents } from "@/lib/amount";
import { ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { saveSetup, splitCents, startFirstDay, useDemo } from "@/lib/demo";
import {
	Button,
	Chevron,
	Dot,
	easeOut,
	Eyebrow,
	Field,
	Group,
	GroupRow,
	Heading,
	Help,
	Lead,
	money,
	Quote,
	RowName,
	RowSub,
	RowValue,
	Sheet,
	SheetActions,
	Split,
	TapRow,
	TextButton,
	Title,
	useSheet,
} from "@/lib/ui";

const SAID = "Gano dos mil quinientos y hoy tengo ochocientos".split(" ");
/** The two amounts the simulated voice understands in `SAID`. */
const HEARD = { income: "2500", today: "800" };

type Content = "voice" | "heard" | "type";

/**
 * Configuración: one phrase with both amounts, or the two fields. The voice fills the same fields that
 * Escríbelo edits, so what each sheet shows is what Confirmar saves.
 */
export function OnboardingScreen() {
	const sheet = useSheet<Content>();
	const [income, setIncomeText] = useState(HEARD.income);
	const [today, setToday] = useState(HEARD.today);
	const incomeCents = parseCents(income);
	// You may have nothing today, but you need to earn something.
	const todayCents = parseCents(today);
	const valid = incomeCents !== null && incomeCents > 0 && todayCents !== null;

	function confirm() {
		if (!valid) return;
		sheet.close();
		saveSetup(incomeCents, todayCents);
		router.push("/split");
	}

	return (
		<View className="flex-1 bg-background">
			<ScrollView contentContainerClassName="px-6 pt-safe-offset-3 pb-[210px]">
				<View className="mb-2.5">
					<Eyebrow>Último paso</Eyebrow>
				</View>
				<Title>¿Cuánto ganas y cuánto tienes hoy?</Title>
				<Lead>Dilo en una frase, por ejemplo: «gano 2500 y hoy tengo 800».</Lead>
				<View className="mt-[18px]">
					<Group>
						<GroupRow name="Ganas por ciclo">
							<RowValue tone="muted">S/ —</RowValue>
						</GroupRow>
						<GroupRow name="Tienes hoy">
							<RowValue tone="muted">S/ —</RowValue>
						</GroupRow>
					</Group>
				</View>
				<View className="mt-3">
					<Help>
						Lo usamos para calcular cuánto puedes gastar cada día. Puedes cambiarlo luego.
					</Help>
				</View>
			</ScrollView>
			<DockButtons solo onSpeak={() => sheet.show("voice")} onType={() => sheet.show("type")} />
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall={sheet.content === "voice"}>
				{sheet.content === "voice" ? (
					<VoiceListening
						key={sheet.key}
						words={SAID}
						highlight={[1, 2, 3, 7]}
						listening={sheet.open}
						onDone={() => {
							setIncomeText(HEARD.income);
							setToday(HEARD.today);
							sheet.swap("heard");
						}}
					/>
				) : sheet.content === "heard" ? (
					<View>
						<Quote>Gano dos mil quinientos y hoy tengo ochocientos</Quote>
						<TapRow onPress={() => sheet.swap("type")}>
							<RowName>Ganas por ciclo</RowName>
							<View className="flex-row items-center gap-1">
								<RowValue>{money(incomeCents ?? 0)}</RowValue>
								<Chevron />
							</View>
						</TapRow>
						<TapRow onPress={() => sheet.swap("type")}>
							<RowName>Tienes hoy</RowName>
							<View className="flex-row items-center gap-1">
								<RowValue>{money(todayCents ?? 0)}</RowValue>
								<Chevron />
							</View>
						</TapRow>
						<SheetActions>
							<Button label="Confirmar" onPress={confirm} />
							<TextButton label="Repetir" onPress={() => sheet.show("voice")} />
						</SheetActions>
					</View>
				) : sheet.content === "type" ? (
					<View>
						<Heading>Escríbelo</Heading>
						<Field
							label="Ganas por ciclo"
							value={income}
							onChangeText={setIncomeText}
							keyboardType="decimal-pad"
							placeholder="S/ 0.00"
						/>
						<Field
							label="Tienes hoy"
							value={today}
							onChangeText={setToday}
							keyboardType="decimal-pad"
							placeholder="S/ 0.00"
						/>
						<SheetActions>
							<Button label="Confirmar" waiting={!valid} onPress={confirm} />
						</SheetActions>
					</View>
				) : null}
			</Sheet>
		</View>
	);
}

const SUBS: Record<Envelope, string> = {
	needs: "Comida, pasajes, servicios",
	wants: "Salidas, antojos, suscripciones",
	savings: "Para tus metas",
};

/** One after the other, 110 ms apart. */
function step(index: number) {
	return FadeInDown.duration(520)
		.delay(index * 110)
		.easing(easeOut)
		.withInitialValues({ transform: [{ translateY: 12 }] });
}

/** Tu reparto: the income split into the three envelopes. Opened without Configuración, it goes there. */
export function SplitScreen() {
	const { setup, split } = useDemo();
	if (!setup) return <Redirect href="/onboarding" />;
	const { incomeCents } = setup;
	const parts: Record<Envelope, number> = {
		needs: split.needs,
		wants: split.wants,
		savings: 100 - split.needs - split.wants,
	};
	return (
		<View className="flex-1 bg-background">
			<ScrollView contentContainerClassName="px-6 pt-safe-offset-3 pb-[140px]">
				<View className="mb-2.5">
					<Eyebrow>Tu reparto</Eyebrow>
				</View>
				<Title>Así se reparten tus {money(incomeCents)}</Title>
				<Lead>Cada vez que cobres, Quipu lo separa solo en tres sobres.</Lead>
				<View className="mt-[18px] mb-1.5">
					<Split parts={parts} />
				</View>
				<View className="mt-3">
					{ENVELOPES.map((envelope, index) => (
						<Animated.View
							key={envelope}
							entering={step(index)}
							className="min-h-[60px] flex-row items-center justify-between gap-3 py-2.5"
						>
							<View className="min-w-0 flex-1 gap-1">
								<View className="flex-row items-center gap-3">
									<Dot envelope={envelope} />
									<Text className="font-sans text-[15px] text-foreground">
										{ENVELOPE_LABELS[envelope]} · {parts[envelope]}%
									</Text>
								</View>
								<RowSub>{SUBS[envelope]}</RowSub>
							</View>
							<RowValue>{money(splitCents(incomeCents, split)[envelope])}</RowValue>
						</Animated.View>
					))}
					<Animated.View entering={step(3)} className="mt-2">
						<Help>Puedes cambiar los porcentajes cuando quieras en Ajustes.</Help>
					</Animated.View>
				</View>
			</ScrollView>
			<View className="absolute inset-x-6 bottom-safe-or-[34px]">
				<Button label="Empezar" onPress={() => startFirstDay(setup)} />
			</View>
		</View>
	);
}
