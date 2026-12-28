// Configuración: what you earn and what you have today, said or typed, then Tu reparto.
import { api } from "@quipu/backend/convex/_generated/api";
import { splitIncome } from "@quipu/backend/shared/format";
import { useStore } from "@tanstack/react-form";
import { useAction, useMutation, useQuery } from "convex/react";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useRef } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as z from "zod/mini";
import { nameSchema } from "@/features/auth";
import {
	DockButtons,
	ErrorSheet,
	OfflineSheet,
	useVoice,
	VoiceListening,
} from "@/features/register";
import { amountSchema, amountText, parseCents } from "@/lib/amount";
import { ENVELOPE_CENTS, ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { errorText } from "@/lib/errors";
import { isOffline, requireConnection, showFieldError, useAppForm, useSave } from "@/lib/form";
import {
	Button,
	Chevron,
	Dot,
	easeOut,
	Eyebrow,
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

type Content =
	| { k: "voice" }
	| { k: "heard"; quote: string }
	| { k: "type" }
	/** Without `message`, nothing was understood. */
	| { k: "error"; message?: string }
	| { k: "offline" };

// You may have nothing today, but you need to earn something.
const setupSchema = z.object({
	name: nameSchema,
	income: amountSchema,
	today: z.string().check(
		z.trim(),
		z.minLength(1, { error: "Escribe un monto.", abort: true }),
		z.refine((value) => parseCents(value) !== null, "Revisa el monto."),
	),
});

/** An amount as a row shows it, with a dash while it is not known. */
function soles(text: string) {
	const cents = parseCents(text);
	return cents === null ? "S/ —" : money(cents);
}

/**
 * Configuración: one phrase with both amounts, or the two fields. The voice fills the same fields that
 * Escríbelo edits, so what each sheet shows is what Confirmar takes to Tu reparto.
 */
export function OnboardingScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const readSetup = useAction(api.interpreter.interpretSetup);
	const sheet = useSheet<Content>();
	/** Changes when the sheet closes, so an answer that comes later is dropped. */
	const turn = useRef(0);
	const voice = useVoice((text) => void heard(text));
	const form = useAppForm({
		defaultValues: { name: profile?.name ?? "", income: "", today: "" },
		validators: { onSubmit: setupSchema },
		onSubmit: ({ value }) => {
			sheet.close();
			router.push({ pathname: "/split", params: value });
		},
		// The phrase did not say one of the two amounts: it is written in its field.
		onSubmitInvalid: () => sheet.swap({ k: "type" }),
	});
	const values = useStore(form.store, (state) => state.values);

	/** Whoever came in from «Ya tengo cuenta» with a new email has no name yet: it goes first. */
	function hasName() {
		const name = nameSchema.safeParse(form.state.values.name);
		if (!name.success) showFieldError(form, "name", name.error.issues[0]?.message ?? "");
		return name.success;
	}

	async function speak() {
		if (!hasName()) return;
		if (await isOffline()) {
			sheet.show({ k: "offline" });
			return;
		}
		sheet.show({ k: "voice" });
		void voice.start();
	}

	async function heard(quote: string) {
		const mine = turn.current;
		try {
			await requireConnection();
			const { incomeCents, todayCents } = await readSetup({ text: quote });
			if (mine !== turn.current) return;
			if (incomeCents === null && todayCents === null) {
				sheet.swap({ k: "error" });
				return;
			}
			// Starts over, so an error from what was typed before does not hold back what was just said.
			form.reset(
				{
					name: form.state.values.name,
					income: amountText(incomeCents),
					today: amountText(todayCents),
				},
				{ keepDefaultValues: true },
			);
			sheet.swap({ k: "heard", quote });
		} catch (caught) {
			sheet.swap({ k: "error", message: errorText(caught) });
		}
	}

	const content = sheet.content;
	const confirm = (
		<form.AppForm>
			<form.SubmitButton label="Confirmar" />
		</form.AppForm>
	);
	return (
		<View className="flex-1 bg-background">
			<ScrollView
				contentContainerClassName="px-6 pt-safe-offset-3 pb-[210px]"
				keyboardShouldPersistTaps="handled"
			>
				<View className="mb-2.5">
					<Eyebrow>Último paso</Eyebrow>
				</View>
				<Title>¿Cuánto ganas y cuánto tienes hoy?</Title>
				<Lead>Dilo en una frase, por ejemplo: «gano 2500 y hoy tengo 800».</Lead>
				{profile?.name ? null : (
					<form.AppField name="name">
						{(field) => (
							<field.TextField
								label="Nombre"
								autoComplete="given-name"
								textContentType="givenName"
								autoCapitalize="words"
							/>
						)}
					</form.AppField>
				)}
				<View className="mt-[18px]">
					<Group>
						<GroupRow name="Ganas por ciclo">
							<RowValue tone="muted">{soles(values.income)}</RowValue>
						</GroupRow>
						<GroupRow name="Tienes hoy">
							<RowValue tone="muted">{soles(values.today)}</RowValue>
						</GroupRow>
					</Group>
				</View>
				<View className="mt-3">
					<Help>
						Lo usamos para calcular cuánto puedes gastar cada día. Puedes cambiarlo luego.
					</Help>
				</View>
			</ScrollView>
			<DockButtons
				solo
				onSpeak={speak}
				onType={() => {
					if (hasName()) sheet.show({ k: "type" });
				}}
			/>
			<Sheet
				isPresented={sheet.open}
				onDismiss={() => {
					turn.current += 1;
					voice.cancel();
					sheet.close();
				}}
				tall={content?.k === "voice" || content?.k === "error"}
			>
				{content?.k === "error" || (content?.k === "voice" && voice.step === "failed") ? (
					<ErrorSheet
						message={content.k === "error" ? content.message : undefined}
						onAgain={speak}
						onType={() => sheet.swap({ k: "type" })}
					/>
				) : content?.k === "voice" ? (
					<VoiceListening
						text={voice.text}
						thinking={voice.step === "understanding" || voice.step === "heard"}
						onStop={voice.stop}
					/>
				) : content?.k === "heard" ? (
					<View>
						<Quote>{content.quote}</Quote>
						<TapRow onPress={() => sheet.swap({ k: "type" })}>
							<RowName>Ganas por ciclo</RowName>
							<View className="flex-row items-center gap-1">
								<RowValue>{soles(values.income)}</RowValue>
								<Chevron />
							</View>
						</TapRow>
						<TapRow onPress={() => sheet.swap({ k: "type" })}>
							<RowName>Tienes hoy</RowName>
							<View className="flex-row items-center gap-1">
								<RowValue>{soles(values.today)}</RowValue>
								<Chevron />
							</View>
						</TapRow>
						<SheetActions>
							{confirm}
							<TextButton label="Repetir" onPress={speak} />
						</SheetActions>
					</View>
				) : content?.k === "type" ? (
					<View>
						<Heading>Escríbelo</Heading>
						<form.AppField name="income">
							{(field) => (
								<field.TextField
									label="Ganas por ciclo"
									keyboardType="decimal-pad"
									placeholder="S/ 0.00"
								/>
							)}
						</form.AppField>
						<form.AppField name="today">
							{(field) => (
								<field.TextField
									label="Tienes hoy"
									keyboardType="decimal-pad"
									placeholder="S/ 0.00"
								/>
							)}
						</form.AppField>
						<SheetActions>{confirm}</SheetActions>
					</View>
				) : content?.k === "offline" ? (
					<OfflineSheet onClose={sheet.close} />
				) : null}
			</Sheet>
		</View>
	);
}

/** The reparto everyone starts with. Sobres, in Ajustes, changes it. */
const SPLIT: Record<Envelope, number> = { needs: 50, wants: 30, savings: 20 };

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
	const setup = useLocalSearchParams<{ name?: string; income?: string; today?: string }>();
	const complete = useMutation(api.profiles.completeOnboarding);
	const { save, saving, error } = useSave();
	const name = setup.name ?? "";
	const incomeCents = parseCents(setup.income ?? "");
	const todayCents = parseCents(setup.today ?? "");
	if (incomeCents === null || todayCents === null) return <Redirect href="/onboarding" />;
	const shares = splitIncome(incomeCents, SPLIT);

	function start(income: number, today: number) {
		return save(async () => {
			// Once it is saved the profile has a plan, and the root layout opens the tabs.
			await complete({
				name,
				cadence: "monthly",
				cycleStartDay: 1,
				incomeCents: income,
				todayCents: today,
				split: SPLIT,
			});
		});
	}

	return (
		<View className="flex-1 bg-background">
			<ScrollView contentContainerClassName="px-6 pt-safe-offset-3 pb-[140px]">
				<View className="mb-2.5">
					<Eyebrow>Tu reparto</Eyebrow>
				</View>
				<Title>Así se reparten tus {money(incomeCents)}</Title>
				<Lead>Cada vez que cobres, Quipu lo separa solo en tres sobres.</Lead>
				<View className="mt-[18px] mb-1.5">
					<Split parts={SPLIT} />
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
										{ENVELOPE_LABELS[envelope]} · {SPLIT[envelope]}%
									</Text>
								</View>
								<RowSub>{SUBS[envelope]}</RowSub>
							</View>
							<RowValue>{money(shares[ENVELOPE_CENTS[envelope]])}</RowValue>
						</Animated.View>
					))}
					<Animated.View entering={step(3)} className="mt-2">
						<Help>Puedes cambiar los porcentajes cuando quieras en Ajustes.</Help>
					</Animated.View>
				</View>
			</ScrollView>
			<View className="absolute inset-x-6 bottom-safe-or-[34px] gap-2">
				{error ? <Help warn>{error}</Help> : null}
				<Button
					label="Empezar"
					waiting={saving}
					onPress={() => void start(incomeCents, todayCents)}
				/>
			</View>
		</View>
	);
}
