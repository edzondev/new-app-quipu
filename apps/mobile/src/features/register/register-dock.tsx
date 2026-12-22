// Hablar and the keyboard over the tabs, and the sheets they open.
import { api } from "@quipu/backend/convex/_generated/api";
import { CANNOT_ANSWER, DAILY_LIMIT, MONTHLY_QUESTIONS } from "@quipu/backend/shared/messages";
import { useAction } from "convex/react";
import { ConvexError } from "convex/values";
import { router, useLocalSearchParams } from "expo-router";
import { type ReactNode, useEffect, useRef } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { type Detection, getDetection } from "@/features/detection";
import { type Gate, PlusGateSheet } from "@/features/plus";
import { RuleSheet } from "@/features/rules";
import { errorText } from "@/lib/errors";
import { isOffline, requireConnection } from "@/lib/form";
import { Icon } from "@/lib/icons";
import { EASE_OUT, Eyebrow, Quote, Sheet, Tap, Toast, useSheet } from "@/lib/ui";
import { AnswerSheet } from "./answer";
import type { Answer, Reading, SaidRule } from "./answer-rules";
import {
	ErrorSheet,
	IncomeSheet,
	LimitSheet,
	MultiSheet,
	NoAnswerSheet,
	OfflineSheet,
	SpendSheet,
	TypeSheet,
} from "./confirm";
import { DetectedSheet, DetectedSource } from "./detected";
import { type Movement, problemOf } from "./movement-rules";
import { useVoice } from "./use-voice";

type Content =
	| { k: "voice" }
	/** `from`: said or typed, so «Repetir» goes back to the same place. */
	| { k: "read"; movements: Movement[]; quote: string; from: "voice" | "type" }
	/** A question, and what it was answered. */
	| { k: "answer"; answer: Answer; quote: string }
	/** A rule said or typed, to confirm. */
	| { k: "rule"; rule: SaidRule; quote: string }
	/** Without `message`, nothing was understood. */
	| { k: "error"; message?: string }
	/** A question Quipu does not answer yet. */
	| { k: "noAnswer" }
	/** What Quipu Gratis does not do, under what was said or the bank's notice. */
	| { k: "plus"; gate: Gate; head: ReactNode }
	/** The phrases of the day are used up. */
	| { k: "limit" }
	| { k: "offline" }
	| { k: "type" }
	/** What a bank's notice read, opened from Quipu's notification. */
	| { k: "detected"; id: string; detection: Detection };

/** q-dock: Hablar and the keyboard. `solo` is the one of Configuración, without tabs below. */
export function DockButtons({
	solo,
	onSpeak,
	onType,
}: {
	solo?: boolean;
	onSpeak: () => void;
	onType: () => void;
}) {
	return (
		<View
			className={
				solo
					? "absolute inset-x-0 bottom-safe-or-10 flex-row justify-center gap-2.5"
					: "absolute inset-x-0 bottom-4 flex-row justify-center gap-2.5"
			}
			pointerEvents="box-none"
		>
			<Tap
				box="h-[58px] flex-row items-center gap-2.5 rounded-full bg-primary pr-[30px] pl-6 lift-dock"
				scale={0.96}
				label="Hablar"
				onPress={onSpeak}
			>
				<Icon name="mic" size={22} colorClassName="accent-primary-foreground" />
				<Text className="font-sans-semibold text-base text-primary-foreground">Hablar</Text>
			</Tap>
			<Tap
				box="size-[58px] items-center justify-center rounded-full border border-hairline bg-popover lift-key"
				pressedBox="size-[58px] items-center justify-center rounded-full border border-hairline bg-muted lift-key"
				scale={0.94}
				label={solo ? "Escribir" : "Escribir un gasto"}
				onPress={onType}
			>
				<Icon name="keyboard" colorClassName="accent-foreground" />
			</Tap>
		</View>
	);
}

// q-wave: 15 bars that breathe at slightly different speeds.
const WAVE = Array.from({ length: 15 }, (_, index) => {
	const n = index + 1;
	let height = "h-[46px] w-1 rounded-full bg-primary";
	let duration = 500;
	let delay = 0;
	if (n % 3 === 0) {
		duration = 420;
		height = "h-[30px] w-1 rounded-full bg-primary";
	}
	if (n % 3 === 1) {
		duration = 580;
		height = "h-10 w-1 rounded-full bg-primary";
	}
	if (n % 4 === 0) {
		delay = -200;
		height = "h-[22px] w-1 rounded-full bg-primary";
	}
	if (n % 5 === 0) {
		delay = -350;
		height = "h-[50px] w-1 rounded-full bg-primary";
	}
	if (n === 1 || n === 15) height = "h-3 w-1 rounded-full bg-primary";
	return { height, duration, delay };
});

const BREATHE = { to: { transform: [{ scaleY: 0.25 }] } };
const BLINK = { "50%": { opacity: 0.25, transform: [{ scale: 0.8 }] } };
const SWEEP = { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 1 }] } };
const wordIn = FadeIn.duration(240);

/**
 * Escuchando… then Entendiendo…: the words appear as they are said and, once it stops listening, the
 * amounts in digits get marked.
 */
export function VoiceListening({
	text,
	thinking,
	onStop,
}: {
	text: string;
	thinking: boolean;
	onStop: () => void;
}) {
	const words = text.split(" ").filter(Boolean);
	return (
		<View className="flex-1">
			<Eyebrow center>{thinking ? "Entendiendo…" : "Escuchando…"}</Eyebrow>
			{thinking ? (
				<View className="mt-1.5 mb-2.5 h-16 flex-row items-center justify-center gap-2">
					{[0, 150, 300].map((delay) => (
						<Animated.View
							key={delay}
							className="size-2.5 rounded-full bg-primary"
							style={{
								animationName: BLINK,
								animationDuration: 900,
								animationDelay: delay,
								animationIterationCount: "infinite",
								animationTimingFunction: "ease-in-out",
							}}
						/>
					))}
				</View>
			) : (
				<View className="mt-1.5 mb-2.5 h-16 flex-row items-center justify-center gap-[5px]">
					{WAVE.map((bar, index) => (
						<Animated.View
							key={index}
							className={bar.height}
							style={{
								animationName: BREATHE,
								animationDuration: bar.duration,
								animationDelay: bar.delay,
								animationIterationCount: "infinite",
								animationDirection: "alternate",
								animationTimingFunction: "ease-in-out",
							}}
						/>
					))}
				</View>
			)}
			<View className="min-h-24 flex-row flex-wrap justify-center px-1.5">
				{words.map((word, index) => (
					<Animated.View key={index} entering={wordIn} className="mx-[3px]">
						{thinking && /\d/.test(word) ? (
							<Animated.View
								className="absolute inset-y-0 -inset-x-[5px] rounded-lg bg-primary-soft"
								style={{
									transformOrigin: "left",
									animationName: SWEEP,
									animationDuration: 420,
									animationTimingFunction: EASE_OUT,
								}}
							/>
						) : null}
						<Text
							className={
								thinking
									? "font-display text-2xl leading-8 tracking-[-0.3px] text-foreground-soft"
									: "font-display text-2xl leading-8 tracking-[-0.3px] text-foreground"
							}
						>
							{word}
						</Text>
					</Animated.View>
				))}
			</View>
			{thinking ? null : (
				<>
					<Tap
						className="mt-2 self-center"
						box="size-16 items-center justify-center rounded-full bg-foreground"
						scale={0.92}
						label="Terminar"
						onPress={onStop}
					>
						<View className="size-5 rounded-[5px] bg-background" />
					</Tap>
					<Text className="mt-2.5 text-center font-sans text-[13px] text-muted-foreground">
						Toca para terminar o haz una pausa
					</Text>
				</>
			)}
		</View>
	);
}

/** The dock of Inicio, Movimientos and Ahorros, with the fade under it and the toast over it. */
export function RegisterDock() {
	const interpret = useAction(api.interpreter.interpret);
	const sheet = useSheet<Content>();
	const voice = useVoice((text) => void heard(text));
	const { detectado } = useLocalSearchParams<{ detectado?: string }>();
	const opened = useRef<string | null>(null);

	// quipu://?detectado=<id>: the id of a movement the Android module read. Each id opens once, and
	// the link is cleared so coming back to Inicio does not open it again.
	useEffect(() => {
		if (!detectado || opened.current === detectado) return;
		opened.current = detectado;
		router.setParams({ detectado: undefined });
		void getDetection(detectado).then((detection) => {
			if (detection) sheet.show({ k: "detected", id: detectado, detection });
		});
	}, [detectado, sheet]);

	async function speak() {
		if (await isOffline()) {
			sheet.show({ k: "offline" });
			return;
		}
		sheet.show({ k: "voice" });
		void voice.start();
	}

	async function heard(quote: string) {
		try {
			await requireConnection();
			open(await interpret({ text: quote }), quote, "voice");
		} catch (caught) {
			const message = errorText(caught);
			if (gated(message, quote)) return;
			sheet.swap(message === DAILY_LIMIT ? { k: "limit" } : { k: "error", message });
		}
	}

	/**
	 * A line typed in Escribir. One spend, or what cannot be saved, goes back there; the rest opens its
	 * sheet. The other errors stay in Escribir, under the line.
	 */
	async function typed(quote: string) {
		try {
			const reading = await interpret({ text: quote });
			if (reading.kind === "movements") {
				const { movements } = reading;
				if (movements.length <= 1 || problemOf(movements)) return movements;
			}
			open(reading, quote, "type");
		} catch (caught) {
			if (!(caught instanceof ConvexError && gated(caught.data, quote))) throw caught;
		}
		return undefined;
	}

	/** What a phrase was read as, in its sheet. */
	function open(reading: Reading, quote: string, from: "voice" | "type") {
		if (reading.kind === "answer") sheet.swap({ k: "answer", answer: reading.answer, quote });
		else if (reading.kind === "rule") sheet.swap({ k: "rule", rule: reading.rule, quote });
		else if (reading.kind === "movements" && reading.movements.length)
			sheet.swap({ k: "read", movements: reading.movements, quote, from });
		else sheet.swap({ k: "error" });
	}

	/** The errors of a question that have a sheet of their own. */
	function gated(message: string, quote: string) {
		if (message === MONTHLY_QUESTIONS) plus("questions", quote);
		else if (message === CANNOT_ANSWER) sheet.swap({ k: "noAnswer" });
		else return false;
		return true;
	}

	function plus(gate: Gate, quote: string) {
		sheet.swap({ k: "plus", gate, head: <Quote>{quote}</Quote> });
	}

	function close() {
		voice.cancel();
		sheet.close();
	}

	const content = sheet.content;
	return (
		<>
			<View
				className="absolute inset-x-0 bottom-0 h-[124px] bg-linear-to-t from-background from-45% to-background/0"
				pointerEvents="none"
			/>
			<DockButtons onSpeak={speak} onType={() => sheet.show({ k: "type" })} />
			<Toast place="dock" />
			<Sheet isPresented={sheet.open} onDismiss={close} tall>
				{content ? (
					<Animated.View
						key={`${sheet.key}-${content.k}`}
						entering={FadeIn.duration(300)}
						className="flex-1"
					>
						{content.k === "error" || (content.k === "voice" && voice.step === "failed") ? (
							<ErrorSheet
								message={content.k === "error" ? content.message : undefined}
								onAgain={speak}
								onType={() => sheet.swap({ k: "type" })}
							/>
						) : content.k === "voice" ? (
							<VoiceListening
								text={voice.text}
								thinking={voice.step === "understanding" || voice.step === "heard"}
								onStop={voice.stop}
							/>
						) : content.k === "read" ? (
							<ReadSheet
								movements={content.movements}
								quote={content.quote}
								onClose={close}
								onAgain={content.from === "type" ? () => sheet.swap({ k: "type" }) : speak}
							/>
						) : content.k === "answer" ? (
							<AnswerSheet answer={content.answer} quote={content.quote} onClose={close} />
						) : content.k === "rule" ? (
							<RuleSheet
								rule={content.rule}
								quote={content.quote}
								onClose={close}
								onLimit={() => plus("rules", content.quote)}
							/>
						) : content.k === "noAnswer" ? (
							<NoAnswerSheet onClose={close} />
						) : content.k === "plus" ? (
							<PlusGateSheet gate={content.gate} head={content.head} onClose={close} />
						) : content.k === "limit" ? (
							<LimitSheet onClose={close} />
						) : content.k === "offline" ? (
							<OfflineSheet onClose={close} />
						) : content.k === "detected" ? (
							<DetectedSheet
								id={content.id}
								detection={content.detection}
								onClose={close}
								onPlus={() =>
									sheet.swap({
										k: "plus",
										gate: "bank",
										head: <DetectedSource detection={content.detection} />,
									})
								}
							/>
						) : (
							<TypeSheet onClose={close} onRead={typed} />
						)}
					</Animated.View>
				) : null}
			</Sheet>
		</>
	);
}

/** What was understood, to confirm: one spend, one income or several movements. */
function ReadSheet({
	movements,
	...rest
}: {
	movements: Movement[];
	quote: string;
	onClose: () => void;
	onAgain: () => void;
}) {
	const [only] = movements;
	if (!only || movements.length > 1) return <MultiSheet movements={movements} {...rest} />;
	return only.kind === "income" ? (
		<IncomeSheet movement={only} onClose={rest.onClose} onAgain={rest.onAgain} />
	) : (
		<SpendSheet movement={only} onClose={rest.onClose} onAgain={rest.onAgain} />
	);
}
