import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import { CONTEXT_WORDS, pickLocale, pickTranscript } from "./voice-rules";

/** Stops this long after the last words, since continuous listening never ends on its own. */
const SILENCE_MS = 2_000;
/** Stops this long after starting when nothing was heard. */
const NOTHING_HEARD_MS = 8_000;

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
		// Android 12 and older cannot list the languages: listen in es-PE over the network.
		return { lang: pickLocale([], []).lang, onDevice: false };
	}
}

/**
 * Listens in Spanish until «Terminar» or a silence, and gives the phrase. Both docks (Inicio and
 * Movimientos) get every event, so each one only listens while it is the one that started.
 * If the user interrupts (closes the sheet, taps again), they simply dictate again.
 */
export function useVoice(onHeard: (text: string) => void) {
	const [step, setStep] = useState<VoiceStep | null>(null);
	const [text, setText] = useState("");
	const listening = useRef(false);
	/** Off as soon as the person closes or ends, also while the microphone is getting ready. */
	const wanted = useRef(false);
	const finals = useRef<string[]>([]);
	const latest = useRef("");
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	function stop() {
		clearTimeout(timer.current);
		wanted.current = false;
		setStep(listening.current ? "understanding" : "failed");
		ExpoSpeechRecognitionModule.stop();
	}

	function stopAfter(ms: number) {
		clearTimeout(timer.current);
		timer.current = setTimeout(stop, ms);
	}

	/** Closes without a result: the sheet was dismissed. */
	function cancel() {
		clearTimeout(timer.current);
		if (listening.current) ExpoSpeechRecognitionModule.abort();
		listening.current = false;
		wanted.current = false;
		setStep(null);
	}

	async function start() {
		wanted.current = true;
		finals.current = [];
		latest.current = "";
		setText("");
		setStep("listening");
		const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
		if (!granted || !ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
			setStep("failed");
			return;
		}
		const { lang, onDevice } = await chooseLocale();
		if (!wanted.current) return;
		listening.current = true;
		ExpoSpeechRecognitionModule.start({
			lang,
			requiresOnDeviceRecognition: onDevice,
			interimResults: true,
			continuous: true,
			maxAlternatives: 3,
			addsPunctuation: false,
			contextualStrings: CONTEXT_WORDS,
		});
		stopAfter(NOTHING_HEARD_MS);
	}

	useSpeechRecognitionEvent("result", ({ isFinal, results }) => {
		if (!listening.current) return;
		const alternatives = results.map((result) => result.transcript);
		// Continuous listening on Android gives one final result per stretch of speech.
		if (isFinal) finals.current.push(pickTranscript(alternatives));
		latest.current = [...finals.current, isFinal ? "" : (alternatives[0] ?? "")].join(" ").trim();
		setText(latest.current);
		stopAfter(SILENCE_MS);
	});
	// Every session ends with «end», also after an error: what was heard, or «No te escuché bien».
	useSpeechRecognitionEvent("end", () => {
		if (!listening.current) return;
		listening.current = false;
		clearTimeout(timer.current);
		const heard = latest.current.trim();
		setStep(heard ? "heard" : "failed");
		if (heard) onHeard(heard);
	});

	useEffect(
		() => () => {
			wanted.current = false;
			if (listening.current) ExpoSpeechRecognitionModule.abort();
		},
		[],
	);

	return { step, text, start, stop, cancel };
}
