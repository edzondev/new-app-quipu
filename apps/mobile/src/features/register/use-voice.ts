import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import { CONTEXT_WORDS, pickLocale, pickTranscript } from "./voice-rules";

/** Stops this long after the last words, since continuous listening never ends on its own. */
const SILENCE_MS = 2_000;
/** Stops this long after starting when nothing was heard. */
const NOTHING_HEARD_MS = 8_000;
/** `volumechange` goes from −2 to 10; above this the wave shows a voice. */
const VOICE_VOLUME = 2;

export type VoiceStep = "listening" | "understanding" | "heard" | "failed";

async function chooseLocale() {
	try {
		const { locales, installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({});
		const { lang, installed } = pickLocale(installedLocales, locales);
		return {
			lang,
			onDevice: installed && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition(),
		};
	} catch {
		// No recognition service to ask: listen in es-PE over the network.
		return { lang: pickLocale([], []).lang, onDevice: false };
	}
}

/**
 * Listens in Spanish until «Detener» or a silence, and gives the phrase. Both docks (Inicio and
 * Movimientos) get every event, so each one only reacts to the session it started.
 */
export function useVoice(onHeard: (text: string) => void) {
	const [step, setStep] = useState<VoiceStep | null>(null);
	const [text, setText] = useState("");
	const [loud, setLoud] = useState(false);
	// "preparing" while asking for permission and the locale; "running" once the recognizer started.
	const session = useRef<"idle" | "preparing" | "running">("idle");
	// An aborted session still sends its «end», maybe after the next one started.
	const aborting = useRef(false);
	const finals = useRef<string[]>([]);
	const latest = useRef("");
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	function stop() {
		clearTimeout(timer.current);
		if (session.current !== "running") return;
		setStep("understanding");
		ExpoSpeechRecognitionModule.stop();
	}

	function stopAfter(ms: number) {
		clearTimeout(timer.current);
		timer.current = setTimeout(stop, ms);
	}

	function finish() {
		session.current = "idle";
		clearTimeout(timer.current);
		const heard = latest.current.trim();
		setStep(heard ? "heard" : "failed");
		if (heard) onHeard(heard);
	}

	/** Closes without a result: the sheet was dismissed. */
	function cancel() {
		clearTimeout(timer.current);
		if (session.current === "running") {
			aborting.current = true;
			ExpoSpeechRecognitionModule.abort();
		}
		session.current = "idle";
		setStep(null);
	}

	async function start() {
		cancel();
		finals.current = [];
		latest.current = "";
		setText("");
		setLoud(false);
		setStep("listening");
		session.current = "preparing";
		const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
		if (session.current !== "preparing") return;
		if (!permission.granted || !ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
			session.current = "idle";
			setStep("failed");
			return;
		}
		const { lang, onDevice } = await chooseLocale();
		if (session.current !== "preparing") return;
		session.current = "running";
		ExpoSpeechRecognitionModule.start({
			lang,
			requiresOnDeviceRecognition: onDevice,
			interimResults: true,
			continuous: true,
			maxAlternatives: 3,
			addsPunctuation: false,
			contextualStrings: CONTEXT_WORDS,
			volumeChangeEventOptions: { enabled: true, intervalMillis: 150 },
		});
		stopAfter(NOTHING_HEARD_MS);
	}

	useSpeechRecognitionEvent("result", ({ isFinal, results }) => {
		if (session.current !== "running") return;
		const alternatives = results.map((result) => result.transcript);
		// Continuous listening on Android gives one final result per stretch of speech.
		if (isFinal) finals.current.push(pickTranscript(alternatives));
		latest.current = [...finals.current, isFinal ? "" : (alternatives[0] ?? "")].join(" ").trim();
		setText(latest.current);
		stopAfter(SILENCE_MS);
	});
	useSpeechRecognitionEvent("volumechange", ({ value }) => {
		if (session.current === "running") setLoud(value > VOICE_VOLUME);
	});
	useSpeechRecognitionEvent("error", ({ error }) => {
		// «aborted» only answers cancel(). Any other error ends with what was heard, or in «No te escuché bien».
		if (error !== "aborted" && session.current === "running") finish();
	});
	useSpeechRecognitionEvent("end", () => {
		if (aborting.current) {
			aborting.current = false;
			return;
		}
		if (session.current === "running") finish();
	});

	useEffect(
		() => () => {
			clearTimeout(timer.current);
			if (session.current === "running") ExpoSpeechRecognitionModule.abort();
		},
		[],
	);

	return { step, text, loud, start, stop, cancel };
}
