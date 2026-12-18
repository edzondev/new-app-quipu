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

/** Asks for the microphone (and speech recognition on iOS). A failure counts as a no. */
async function askPermission(): Promise<boolean> {
	try {
		const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
		return granted;
	} catch {
		return false;
	}
}

/** Starts the recognizer. False when it would not start. */
function listen(lang: string, onDevice: boolean): boolean {
	try {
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
		return true;
	} catch {
		return false;
	}
}

/**
 * Listens in Spanish until «Detener» or a silence, and gives the phrase. Both docks (Inicio and
 * Movimientos) get every event, so each one only reacts to the attempt it started.
 */
export function useVoice(onHeard: (text: string) => void) {
	const [step, setStep] = useState<VoiceStep | null>(null);
	const [text, setText] = useState("");
	const [loud, setLoud] = useState(false);
	// Grows on every start and every cancel. After each wait, an attempt that is no longer this
	// number gives up: another one started or it was cancelled.
	const attempt = useRef(0);
	// The attempt whose recognizer is running; recognizer events only count for it. Nothing waits
	// for a cancelled attempt's «end»: if it never comes, the next attempt still ends with its own.
	const listening = useRef<number | null>(null);
	const finals = useRef<string[]>([]);
	const latest = useRef("");
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	const isCurrent = () => listening.current === attempt.current;

	function finish() {
		listening.current = null;
		clearTimeout(timer.current);
		const heard = latest.current.trim();
		setStep(heard ? "heard" : "failed");
		if (heard) onHeard(heard);
	}

	/** Ends the current attempt without asking for its result. */
	function drop() {
		attempt.current += 1;
		clearTimeout(timer.current);
		if (listening.current !== null) ExpoSpeechRecognitionModule.abort();
		listening.current = null;
	}

	/** Closes without a result: the sheet was dismissed. */
	function cancel() {
		drop();
		setStep(null);
	}

	/** «Detener». While still asking for permission or choosing the language, that attempt ends here. */
	function stop() {
		clearTimeout(timer.current);
		if (isCurrent()) {
			setStep("understanding");
			ExpoSpeechRecognitionModule.stop();
			return;
		}
		drop();
		setStep("failed");
	}

	function stopAfter(ms: number) {
		clearTimeout(timer.current);
		timer.current = setTimeout(stop, ms);
	}

	async function start() {
		// A second tap ends the first attempt, so only the last one opens the microphone.
		drop();
		const current = attempt.current;
		finals.current = [];
		latest.current = "";
		setText("");
		setLoud(false);
		setStep("listening");
		const granted = await askPermission();
		if (current !== attempt.current) return;
		if (!granted || !ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
			setStep("failed");
			return;
		}
		const { lang, onDevice } = await chooseLocale();
		if (current !== attempt.current) return;
		listening.current = current;
		if (!listen(lang, onDevice)) {
			listening.current = null;
			setStep("failed");
			return;
		}
		stopAfter(NOTHING_HEARD_MS);
	}

	useSpeechRecognitionEvent("result", ({ isFinal, results }) => {
		if (!isCurrent()) return;
		const alternatives = results.map((result) => result.transcript);
		// Continuous listening on Android gives one final result per stretch of speech.
		if (isFinal) finals.current.push(pickTranscript(alternatives));
		latest.current = [...finals.current, isFinal ? "" : (alternatives[0] ?? "")].join(" ").trim();
		setText(latest.current);
		stopAfter(SILENCE_MS);
	});
	useSpeechRecognitionEvent("volumechange", ({ value }) => {
		if (isCurrent()) setLoud(value > VOICE_VOLUME);
	});
	// An error ends with what was heard, or in «No te escuché bien».
	useSpeechRecognitionEvent("error", () => {
		if (isCurrent()) finish();
	});
	useSpeechRecognitionEvent("end", () => {
		if (isCurrent()) finish();
	});

	// Leaving the screen ends the attempt, so one still waiting never opens the microphone.
	useEffect(() => drop, []);

	return { step, text, loud, start, stop, cancel };
}
