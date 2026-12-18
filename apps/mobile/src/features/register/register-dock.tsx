// Hablar and the keyboard over the tabs, and the sheets they open. The voice is simulated with the
// prototype's five phrases, one after the other, until the real recognizer is connected.
import * as Haptics from "expo-haptics";
import { useNetworkState } from "expo-network";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { ENVELOPE_LABELS, type Envelope } from "@/lib/budget";
import { addMovements, type DemoMovement, removeMovements, showToast, useDemo } from "@/lib/demo";
import { Icon } from "@/lib/icons";
import { EASE_OUT, Eyebrow, money, Sheet, Tap, Toast, useSheet } from "@/lib/ui";
import {
	AskSheet,
	ErrorSheet,
	IncomeSheet,
	type Item,
	MultiSheet,
	OfflineSheet,
	RuleSheet,
	SavedSheet,
	TypeSheet,
} from "./confirm";

type Phrase = { words: string[]; highlight: number[] } & (
	| { kind: "one"; item: Item }
	/** `quote`: the phrase as Varios gastos shows it in the design, with the amounts in digits. */
	| { kind: "multi"; items: Item[]; quote: string }
	| { kind: "income"; item: { concept: string; cents: number } }
	| { kind: "ask" }
	| { kind: "error" }
);

const PHRASES: Phrase[] = [
	{
		kind: "one",
		words: "Treinta y cinco soles en almuerzo con amigos".split(" "),
		highlight: [0, 1, 2, 3],
		item: { concept: "Almuerzo con amigos", cents: 3500, kind: "wants" },
	},
	{
		kind: "multi",
		words: "Taxi doce cincuenta, menú quince y ocho de pasaje".split(" "),
		highlight: [1, 2, 4, 6],
		quote: "Taxi 12.50, menú 15 y 8 de pasaje",
		items: [
			{ concept: "Taxi", cents: 1250, kind: "needs" },
			{ concept: "Menú", cents: 1500, kind: "needs" },
			{ concept: "Pasaje", cents: 800, kind: "needs" },
		],
	},
	{
		kind: "income",
		words: "Me pagaron dos mil quinientos de sueldo".split(" "),
		highlight: [2, 3, 4],
		item: { concept: "Sueldo", cents: 250000 },
	},
	{ kind: "ask", words: "¿Cuánto gasté en taxi este mes?".split(" "), highlight: [3, 4, 5] },
	{ kind: "error", words: "Eh… este… nada, nada".split(" "), highlight: [] },
];

type Content =
	| { k: "voice"; phrase: number }
	| { k: "saved"; id: number }
	/** `from`: said or typed, so «Repetir» goes back to the same place. */
	| { k: "multi"; items: Item[]; quote: string; from: "voice" | "type" }
	| { k: "income"; item: { concept: string; cents: number } }
	| { k: "error" }
	| { k: "ask" }
	| { k: "rule" }
	| { k: "offline"; quote: string }
	| { k: "type" };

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
 * Escuchando… then Entendiendo…: the words appear one by one and the amount gets marked. Ends by
 * calling `onDone`, on its own after a pause or when «Terminar» is touched.
 */
export function VoiceListening({
	words,
	highlight,
	listening,
	onDone,
}: {
	words: string[];
	highlight: number[];
	/** False once the sheet closes: the sheet keeps it on screen as it leaves, but a listening you
	 * cancel never ends in `onDone`. */
	listening: boolean;
	onDone: () => void;
}) {
	const [shown, setShown] = useState(0);
	const [thinking, setThinking] = useState(false);

	// The simulated recognizer: a word every 190 ms, 900 ms of silence, 1.1 s to understand.
	useEffect(() => {
		if (!listening) return;
		if (thinking) {
			const timer = setTimeout(onDone, 1100);
			return () => clearTimeout(timer);
		}
		if (shown < words.length) {
			const timer = setTimeout(() => setShown(shown + 1), 190);
			return () => clearTimeout(timer);
		}
		const timer = setTimeout(() => setThinking(true), 900);
		return () => clearTimeout(timer);
	}, [listening, thinking, shown, words.length, onDone]);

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
				{words.slice(0, thinking ? words.length : shown).map((word, index) => (
					<Animated.View key={index} entering={wordIn} className="mx-[3px]">
						{thinking && highlight.includes(index) ? (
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
						onPress={() => setThinking(true)}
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
	const demo = useDemo();
	const network = useNetworkState();
	const offline = network.isConnected === false || network.isInternetReachable === false;
	const sheet = useSheet<Content>();
	// The prototype says its phrases in turn: each Hablar is the next one.
	const [said, setSaid] = useState(0);

	function listen(phrase: number) {
		sheet.show({ k: "voice", phrase });
	}

	function speak() {
		listen(said % PHRASES.length);
		setSaid(said + 1);
	}

	function heard(index: number) {
		const phrase = PHRASES[index];
		if (!phrase) return;
		if (offline && phrase.kind !== "error" && phrase.kind !== "ask") {
			const list: Pick<DemoMovement, "concept" | "cents" | "kind">[] =
				phrase.kind === "one"
					? [phrase.item]
					: phrase.kind === "multi"
						? phrase.items
						: [{ ...phrase.item, kind: "income" }];
			addMovements(list.map((item) => ({ ...item, pending: true })));
			sheet.swap({ k: "offline", quote: phrase.words.join(" ") });
			return;
		}
		if (phrase.kind === "one") {
			const [id = 0] = addMovements([phrase.item]);
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
			sheet.swap({ k: "saved", id });
		} else if (phrase.kind === "multi") {
			sheet.swap({ k: "multi", items: phrase.items, quote: phrase.quote, from: "voice" });
		} else if (phrase.kind === "income") {
			sheet.swap({ k: "income", item: phrase.item });
		} else if (phrase.kind === "ask") {
			sheet.swap({ k: "ask" });
		} else {
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
			sheet.swap({ k: "error" });
		}
	}

	function again() {
		listen(Math.max(0, said - 1) % PHRASES.length);
	}

	function typed(concept: string, cents: number, envelope: Envelope) {
		const ids = addMovements([{ concept, cents, kind: envelope }]);
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
		if (concept === "Tambo" && envelope === "wants" && demo.plus && !demo.tamboRule) {
			sheet.swap({ k: "rule" });
			return;
		}
		sheet.close();
		showToast(`Anotado: ${money(cents)} en ${ENVELOPE_LABELS[envelope]}`, () =>
			removeMovements(ids),
		);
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
			<Sheet isPresented={sheet.open} onDismiss={sheet.close} tall={content?.k !== "rule"}>
				{content ? (
					<Animated.View
						key={`${sheet.key}-${content.k}`}
						entering={FadeIn.duration(300)}
						className="flex-1"
					>
						{content.k === "voice" ? (
							<VoiceListening
								words={PHRASES[content.phrase]?.words ?? []}
								highlight={PHRASES[content.phrase]?.highlight ?? []}
								listening={sheet.open}
								onDone={() => heard(content.phrase)}
							/>
						) : content.k === "saved" ? (
							<SavedSheet id={content.id} onClose={sheet.close} />
						) : content.k === "multi" ? (
							<MultiSheet
								items={content.items}
								quote={content.quote}
								onClose={sheet.close}
								onAgain={content.from === "type" ? () => sheet.swap({ k: "type" }) : again}
							/>
						) : content.k === "income" ? (
							<IncomeSheet item={content.item} onClose={sheet.close} onAgain={again} />
						) : content.k === "error" ? (
							<ErrorSheet onAgain={speak} onType={() => sheet.swap({ k: "type" })} />
						) : content.k === "offline" ? (
							<OfflineSheet quote={content.quote} onClose={sheet.close} />
						) : content.k === "ask" ? (
							<AskSheet onClose={sheet.close} />
						) : content.k === "rule" ? (
							<RuleSheet onClose={sheet.close} />
						) : (
							<TypeSheet
								onSave={typed}
								onMany={(items, quote) => sheet.swap({ k: "multi", items, quote, from: "type" })}
							/>
						)}
					</Animated.View>
				) : null}
			</Sheet>
		</>
	);
}
