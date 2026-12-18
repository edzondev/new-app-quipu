import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Button, Eyebrow, Sheet } from "@/lib/ui";
import { Confirm, useDrafts } from "./confirm";
import { CorrectScreen } from "./correct-screen";
import { interpret } from "./interpret";
import { useVoice } from "./use-voice";

// The design's wave, and a low one for silence. Whole class names, so Uniwind sees them.
const WAVE_VOICE = [
	"h-2.5 w-1 rounded-[2px] bg-primary",
	"h-4.5 w-1 rounded-[2px] bg-primary",
	"h-7 w-1 rounded-[2px] bg-primary",
	"h-10 w-1 rounded-[2px] bg-primary",
	"h-6.5 w-1 rounded-[2px] bg-primary",
	"h-8.5 w-1 rounded-[2px] bg-primary",
	"h-11.5 w-1 rounded-[2px] bg-primary",
	"h-7.5 w-1 rounded-[2px] bg-primary",
	"h-5 w-1 rounded-[2px] bg-primary",
	"h-9.5 w-1 rounded-[2px] bg-primary",
	"h-6 w-1 rounded-[2px] bg-primary",
	"h-8 w-1 rounded-[2px] bg-primary",
	"h-4 w-1 rounded-[2px] bg-primary",
	"h-5.5 w-1 rounded-[2px] bg-primary",
	"h-3 w-1 rounded-[2px] bg-primary",
];
const WAVE_SILENCE = [
	"h-1 w-1 rounded-[2px] bg-primary",
	"h-1.5 w-1 rounded-[2px] bg-primary",
	"h-2.5 w-1 rounded-[2px] bg-primary",
	"h-3.5 w-1 rounded-[2px] bg-primary",
	"h-2 w-1 rounded-[2px] bg-primary",
	"h-3 w-1 rounded-[2px] bg-primary",
	"h-4 w-1 rounded-[2px] bg-primary",
	"h-2.5 w-1 rounded-[2px] bg-primary",
	"h-1.5 w-1 rounded-[2px] bg-primary",
	"h-3.5 w-1 rounded-[2px] bg-primary",
	"h-2 w-1 rounded-[2px] bg-primary",
	"h-3 w-1 rounded-[2px] bg-primary",
	"h-1.5 w-1 rounded-[2px] bg-primary",
	"h-2 w-1 rounded-[2px] bg-primary",
	"h-1 w-1 rounded-[2px] bg-primary",
];

function LiveText({ text }: { text: string }) {
	return (
		<Text className="mt-1.5 mb-1 min-h-[29px] px-2.5 text-center font-display text-[22px] leading-[29px] text-foreground">
			{text}
		</Text>
	);
}

/** L: «Escuchando…», the wave, the live phrase and «Detener». */
function Listening({ text, loud, onStop }: { text: string; loud: boolean; onStop: () => void }) {
	return (
		<View className="items-center">
			<Eyebrow>Escuchando…</Eyebrow>
			<View className="mt-3 mb-2 h-15 flex-row items-center justify-center gap-[5px]">
				{(loud ? WAVE_VOICE : WAVE_SILENCE).map((bar, index) => (
					<View key={index} className={bar} />
				))}
			</View>
			<LiveText text={text} />
			<Pressable
				className="mt-4 size-15 items-center justify-center rounded-full bg-foreground"
				accessibilityRole="button"
				accessibilityLabel="Detener"
				onPress={onStop}
			>
				<View className="size-4.5 rounded bg-background" />
			</Pressable>
		</View>
	);
}

/** M: «Entendiendo…» with the phrase. */
function Understanding({ text }: { text: string }) {
	return (
		<View className="items-center">
			<Eyebrow>Entendiendo…</Eyebrow>
			<View className="mt-3 mb-1.5 h-10 flex-row items-center justify-center gap-2">
				<View className="size-[9px] rounded-full bg-primary opacity-35" />
				<View className="size-[9px] rounded-full bg-primary opacity-60" />
				<View className="size-[9px] rounded-full bg-primary" />
			</View>
			<LiveText text={text} />
		</View>
	);
}

/** R: nothing heard or understood. */
function NotHeard({ onRetry, onWrite }: { onRetry: () => void; onWrite: () => void }) {
	return (
		<View>
			<View className="mx-auto mt-2 mb-3.5 size-19 items-center justify-center rounded-full bg-peach">
				<Image
					source={require("@/assets/mira/mic.png")}
					className="size-8"
					tintColorClassName="accent-warning-foreground"
				/>
				<View className="absolute h-0.5 w-11 -rotate-45 rounded-[1px] bg-warning-foreground" />
			</View>
			<Text className="mt-1 mb-1.5 text-center font-display text-[25px] leading-[30px] text-foreground">
				No te escuché bien
			</Text>
			<View className="mt-4.5 gap-1">
				<Button label="Intentar de nuevo" variant="primary" onPress={onRetry} />
				<Button label="Escribir" variant="text" onPress={onWrite} />
			</View>
		</View>
	);
}

/** «Hablar» and the keyboard, above the tabs. «Hablar» opens the voice sheet. */
export function RegisterDock() {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [correcting, setCorrecting] = useState<number | null>(null);
	const drafts = useDrafts(close);
	const voice = useVoice((text) => drafts.load(interpret(text)));

	function talk() {
		void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
		setOpen(true);
		void voice.start();
	}

	function close() {
		voice.cancel();
		setOpen(false);
		setCorrecting(null);
	}

	function write() {
		close();
		router.push("/write");
	}

	const understood = voice.step === "heard" && drafts.drafts.length > 0;
	const correctingDraft = correcting === null ? undefined : drafts.drafts[correcting];

	return (
		<>
			<View className="pointer-events-box-none absolute right-0 bottom-4 left-0 flex-row justify-center gap-2.5">
				{/* While a save goes on, even with the sheet closed, a new dictation would get its result. */}
				<Pressable
					className="h-14 flex-row items-center gap-2.5 rounded-full bg-primary pr-7.5 pl-6"
					accessibilityRole="button"
					accessibilityState={{ disabled: drafts.saving }}
					disabled={drafts.saving}
					onPress={talk}
				>
					<Image
						source={require("@/assets/mira/mic.png")}
						className="size-[22px]"
						tintColorClassName="accent-primary-foreground"
					/>
					<Text className="font-sans text-base text-primary-foreground">Hablar</Text>
				</Pressable>
				<Pressable
					className="size-14 items-center justify-center rounded-full border border-border bg-popover"
					accessibilityRole="button"
					accessibilityLabel="Escribir"
					onPress={() => router.push("/write")}
				>
					<Image
						source={require("@/assets/mira/keyboard.png")}
						className="size-[22px]"
						tintColorClassName="accent-foreground"
					/>
				</Pressable>
			</View>
			<Sheet isPresented={open && correcting === null} onDismiss={close}>
				{!open ? null : voice.step === "listening" ? (
					<Listening text={voice.text} loud={voice.loud} onStop={voice.stop} />
				) : voice.step === "understanding" ? (
					<Understanding text={voice.text} />
				) : understood ? (
					<Confirm
						drafts={drafts.drafts}
						quote={voice.text}
						saving={drafts.saving}
						size="sheet"
						onChange={drafts.change}
						onCorrect={setCorrecting}
						onSave={drafts.save}
						onRepeat={() => void voice.start()}
					/>
				) : voice.step ? (
					<NotHeard onRetry={() => void voice.start()} onWrite={write} />
				) : null}
			</Sheet>
			{correcting !== null && correctingDraft ? (
				<CorrectScreen
					movement={correctingDraft.movement}
					onApply={(movement) => {
						drafts.change(correcting, movement);
						setCorrecting(null);
					}}
					onClose={() => setCorrecting(null)}
				/>
			) : null}
		</>
	);
}
