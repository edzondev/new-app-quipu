import { ExpoSpeechRecognitionModule as speech } from "expo-speech-recognition";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
	Animated,
	Linking,
	Modal,
	Pressable,
	ScrollView,
	Text,
	Vibration,
	View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { findAmount } from "./interpret";
import { amber, Button, clay, Icon, LinkButton, paper, RoundButton, styles } from "./ui";

export function Sheet({ children, close }: { children: ReactNode; close: () => void }) {
	const reduced = useReducedMotion();
	const { bottom } = useSafeAreaInsets();
	const [progress] = useState(() => new Animated.Value(0));
	useEffect(() => {
		const motion = Animated.timing(progress, {
			toValue: 1,
			duration: reduced ? 150 : 240,
			useNativeDriver: true,
		});
		motion.start();
		return () => motion.stop();
	}, [reduced, progress]);
	return (
		<Modal transparent onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
			<Animated.View
				style={{
					flex: 1,
					justifyContent: "flex-end",
					backgroundColor: "#1D161061",
					opacity: progress,
				}}
			>
				<Pressable accessible={false} style={{ flex: 1 }} onPress={close} />
				<Animated.View
					style={{
						maxHeight: "94%",
						backgroundColor: paper,
						borderTopLeftRadius: 28,
						borderTopRightRadius: 28,
						transform: [
							{
								translateY: progress.interpolate({
									inputRange: [0, 1],
									outputRange: [reduced ? 0 : 100, 0],
								}),
							},
						],
					}}
				>
					<ScrollView
						keyboardShouldPersistTaps="handled"
						contentContainerStyle={{
							paddingTop: 8,
							paddingHorizontal: 24,
							paddingBottom: bottom + 16,
						}}
					>
						<View
							style={{
								width: 36,
								height: 4,
								borderRadius: 2,
								backgroundColor: "#CFC6BA",
								alignSelf: "center",
								marginBottom: 8,
							}}
						/>
						{children}
					</ScrollView>
				</Animated.View>
			</Animated.View>
		</Modal>
	);
}

export function Heading({
	title,
	close,
	live = false,
	warning = false,
}: {
	title: string;
	close: () => void;
	live?: boolean;
	warning?: boolean;
}) {
	return (
		<View style={[styles.row, { minHeight: 48, justifyContent: "space-between" }]}>
			<View style={[styles.row, { gap: 8 }]}>
				{live && (
					<View style={[styles.dot, { backgroundColor: clay, boxShadow: "0 0 0 4px #B54D2629" }]} />
				)}
				{warning && <Icon name="info" color={amber} size={16} />}
				<Text accessibilityLiveRegion="polite" style={[styles.label, warning && { color: amber }]}>
					{title}
				</Text>
			</View>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="Cancelar"
				onPress={close}
				style={[styles.center, { width: 48, height: 48, marginRight: -12 }]}
			>
				<Icon name="close" />
			</Pressable>
		</View>
	);
}
function Phrase({ text }: { text: string }) {
	const amount = findAmount(text);
	return (
		<Text
			accessibilityLiveRegion="polite"
			style={[styles.title, { fontSize: 30, lineHeight: 36, marginTop: 10 }]}
		>
			{amount ? (
				<>
					{text.slice(0, amount.start)}
					<Text style={{ color: clay }}>{text.slice(amount.start, amount.end)}</Text>
					{text.slice(amount.end)}
				</>
			) : (
				text
			)}
		</Text>
	);
}
const heights = [
	9, 13, 10, 16, 16, 26, 18, 30, 29, 41, 24, 42, 35, 51, 32, 35, 52, 26, 44, 34, 47, 24, 33, 25, 28,
	15, 19, 14, 15, 10, 9,
];

function usePulse() {
	const reduced = useReducedMotion();
	const [value] = useState(() => new Animated.Value(1));
	useEffect(() => {
		if (reduced) return;
		const loop = Animated.loop(
			Animated.sequence(
				[0.5, 1].map((toValue) =>
					Animated.timing(value, { toValue, duration: 800, useNativeDriver: true }),
				),
			),
		);
		loop.start();
		return () => loop.stop();
	}, [value, reduced]);
	return value;
}
function Wave({ quiet = false }: { quiet?: boolean }) {
	const pulse = usePulse();
	return (
		<Animated.View
			accessible={false}
			style={[
				styles.row,
				styles.center,
				{ height: 68, marginTop: 14, gap: 4, transform: [{ scaleY: quiet ? 1 : pulse }] },
			]}
		>
			{heights.map((height, i) => (
				<View
					key={i}
					style={{
						width: 4,
						borderRadius: 2,
						height: quiet ? 4 : height,
						backgroundColor: quiet ? amber : "#CC6A40",
						opacity: quiet ? 0.55 : 1 - Math.abs(i - 15) * 0.038,
					}}
				/>
			))}
		</Animated.View>
	);
}

export function Understanding({
	phrase,
	close,
	done,
}: {
	phrase: string;
	close: () => void;
	done: () => void;
}) {
	const pulse = usePulse();
	const finish = useEffectEvent(done);
	useEffect(() => {
		// Leave the live region visible for one transition, even with a local result.
		const timer = setTimeout(() => finish(), 650);
		return () => clearTimeout(timer);
	}, []);
	return (
		<View style={{ minHeight: 380 }}>
			<Heading title="Entendiendo…" live close={close} />
			<Phrase text={phrase} />
			<Animated.View style={{ opacity: pulse, marginTop: 10 }}>
				{[
					[92, 36, 0],
					[200, 52, 14],
					[230, 22, 12],
					[0, 50, 22],
				].map(([width, height, marginTop]) => (
					<View
						key={height}
						style={{
							width: width || "100%",
							height,
							marginTop,
							borderRadius: height === 50 ? 25 : 12,
							backgroundColor: "#EFE9DF",
						}}
					/>
				))}
			</Animated.View>
		</View>
	);
}

type SpeechProps = {
	close: () => void;
	write: () => void;
	heard: (phrase: string) => void;
	amountOnly?: boolean;
};
export function Listening({ close, write, heard, amountOnly }: SpeechProps) {
	const [status, setStatus] = useState<"listening" | "denied" | "unclear">("listening");
	const [text, setText] = useState("");
	const stop = useRef(() => {});
	const deliver = useEffectEvent(heard);

	useEffect(() => {
		if (status !== "listening") return;
		let active = true,
			started = false,
			stopping = false;
		let transcript = "";
		let limit: ReturnType<typeof setTimeout>,
			silence: ReturnType<typeof setTimeout>,
			fallback: ReturnType<typeof setTimeout>;
		function finish() {
			if (!active) return;
			active = false;
			if (transcript) deliver(transcript);
			else setStatus("unclear");
		}
		function halt() {
			if (!active || stopping || !started) return;
			stopping = true;
			speech.stop();
			fallback = setTimeout(finish, 1200);
		}
		stop.current = halt;
		const listeners = [
			speech.addListener("result", (event) => {
				if (!active || !started) return;
				const phrase = event.results[0]?.transcript.trim();
				if (phrase) {
					transcript = phrase;
					setText(phrase);
				}
				clearTimeout(silence);
				if (event.isFinal) finish();
				else silence = setTimeout(halt, 1500);
			}),
			speech.addListener("end", () => {
				if (started) finish();
			}),
			speech.addListener("error", (event) => {
				if (!active || !started) return;
				if (event.error === "not-allowed") {
					active = false;
					setStatus("denied");
				} else finish();
			}),
		];
		async function start() {
			try {
				const permission = await speech.requestPermissionsAsync();
				if (!active) return;
				if (!permission.granted) {
					setStatus("denied");
					return;
				}
				Vibration.vibrate(30);
				started = true;
				speech.start({
					lang: "es-PE",
					interimResults: true,
					androidIntentOptions: {
						EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1500,
						EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 1500,
					},
				});
				limit = setTimeout(halt, 15000);
			} catch {
				finish();
			}
		}
		void start();
		return () => {
			active = false;
			listeners.forEach((listener) => listener.remove());
			clearTimeout(limit);
			clearTimeout(silence);
			clearTimeout(fallback);
			if (started) speech.abort();
		};
	}, [status]);

	const writeTitle = amountOnly ? "Escribir el monto" : "Escribir en una línea";
	if (status === "denied")
		return (
			<>
				<Heading warning title="Micrófono" close={close} />
				<Text
					style={[
						styles.title,
						{ color: amber, fontSize: 30, lineHeight: 36, marginTop: 10, marginBottom: 24 },
					]}
				>
					Quipu necesita tu micrófono para dictar.
				</Text>
				<Button
					title="Abrir Ajustes del teléfono"
					onPress={() => {
						close();
						void Linking.openSettings();
					}}
				/>
				<LinkButton title={amountOnly ? writeTitle : "Escribir el gasto"} onPress={write} />
			</>
		);
	if (status === "unclear")
		return (
			<View style={{ minHeight: 340 }}>
				<Heading warning title="Sin audio claro" close={close} />
				<View style={{ minHeight: 112, marginTop: 10 }}>
					<Text
						style={[styles.title, { color: amber, fontSize: 30, lineHeight: 36, marginTop: 0 }]}
					>
						No te escuché bien
					</Text>
					<Text style={styles.sub}>Hay mucho ruido. Acércate al micrófono o escribe.</Text>
				</View>
				<Wave quiet />
				<View style={[styles.row, { marginTop: 14, flexWrap: "wrap", justifyContent: "center" }]}>
					<Button
						mic
						title="Intentar de nuevo"
						onPress={() => {
							setText("");
							setStatus("listening");
						}}
					/>
					<LinkButton title={writeTitle + " ›"} onPress={write} />
				</View>
			</View>
		);
	return (
		<View style={{ minHeight: 392 }}>
			<Heading live title="Escuchando…" close={close} />
			<View style={{ minHeight: 122 }}>
				<Phrase text={text} />
			</View>
			<Wave />
			<View style={[styles.center, { height: 76, marginTop: 16 }]}>
				<View style={{ position: "absolute", left: 0 }}>
					<RoundButton name="keyboard" title={writeTitle} onPress={write} />
				</View>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Parar"
					onPress={() => stop.current()}
					style={[
						styles.center,
						{
							width: 72,
							height: 72,
							borderRadius: 36,
							backgroundImage:
								"radial-gradient(120% 120% at 30% 20%, #D27450 0%, #B54D26 52%, #943F1F 100%)",
							backgroundColor: clay,
							boxShadow: "0 0 0 8px #B54D261F",
						},
					]}
				>
					<View style={{ width: 22, height: 22, borderRadius: 5, backgroundColor: "white" }} />
				</Pressable>
			</View>
			<Text style={[styles.hint, { marginTop: 14, textAlign: "center" }]}>
				Se detiene sola cuando terminas.
			</Text>
		</View>
	);
}
