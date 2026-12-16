import { api } from "@quipu/backend/convex/_generated/api";
import { normalizeEmail } from "@quipu/backend/shared/email";
import { resolveCycle } from "@quipu/backend/shared/start-day";
import { useMutation } from "convex/react";
import { deleteItemAsync, getItemAsync } from "expo-secure-store";
import { useContext, useState } from "react";
import { Keyboard, Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import { authClient } from "./auth";
import { interpret, readAmount } from "./interpret";
import { ProfileName } from "./session";
import { Listening, Sheet } from "./speech";
import { Button, clay, Hero, RoundButton, Screen, styles, Warning } from "./ui";

type Answer = { raw: string; phrase?: string };
const empty: Answer = { raw: "" };
function spokenAnswer(phrase: string): Answer | null {
	const result = interpret(phrase);
	return "error" in result || result.amountCents === null
		? null
		: { raw: (result.amountCents / 100).toFixed(2), phrase };
}
export function Onboarding() {
	const [income, setIncome] = useState<number | null>(null);
	const [today, setToday] = useState(empty);
	const [answer, setAnswer] = useState(empty);
	const [editing, setEditing] = useState(false);
	const [listening, setListening] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const complete = useMutation(api.profiles.completeOnboarding);
	const profileName = useContext(ProfileName);
	const session = authClient.useSession();
	const first = income === null;
	const { width } = useWindowDimensions();
	const value = readAmount(answer.raw);
	const amount = "amountCents" in value ? value.amountCents : null;
	function dictate(phrase: string) {
		setListening(false);
		const parts = first ? phrase.split(/\s+y\s+(?=(?:hoy\s+)?tengo\b)/i) : [phrase];
		const next = spokenAnswer(parts[0]);
		if (!next) {
			setError("Revisa el monto.");
			return;
		}
		if (first) setToday(parts[1] ? (spokenAnswer(parts[1]) ?? empty) : empty);
		setAnswer(next);
		setError("");
	}
	function speak() {
		Keyboard.dismiss();
		setEditing(false);
		setListening(true);
	}
	function write() {
		setListening(false);
		setEditing(true);
	}
	async function next() {
		if (busy || amount === null) return;
		Keyboard.dismiss();
		setEditing(false);
		setError("");
		if (first) {
			setIncome(amount);
			setAnswer(today);
			return;
		}
		setBusy(true);
		try {
			const pending = await getItemAsync("quipu.registration");
			const registration = pending ? JSON.parse(pending) : null;
			const name =
				registration?.email === normalizeEmail(session.data?.user.email ?? "")
					? registration.name
					: profileName;
			await complete({
				name,
				...resolveCycle("variable", "1"),
				...(income ? { incomeCents: income } : {}),
				todayCents: amount,
				split: { needs: 50, wants: 30, savings: 20 },
			});
			void deleteItemAsync("quipu.registration").catch(() => {});
		} catch {
			setError("Algo salió mal. Inténtalo otra vez.");
			setBusy(false);
		}
	}
	return (
		<Screen>
			<Text
				style={[styles.hint, { fontFamily: "IBMPlexMono600", letterSpacing: 0.96, fontSize: 12 }]}
			>
				{first ? "1" : "2"} DE 2
			</Text>
			<Text style={styles.title}>{first ? "¿Cuánto ganas?" : "¿Cuánto tienes hoy?"}</Text>
			<Text style={styles.sub}>
				{first ? "Por ciclo de cobro." : "Lo que tienes ahora, sumando efectivo y cuentas."}
			</Text>
			<View style={{ marginTop: 64 }}>
				{editing ? (
					<View style={styles.row}>
						<Text style={[styles.mono, { fontSize: 22 }]}>S/</Text>
						<TextInput
							autoFocus
							accessibilityLabel="Monto"
							inputMode="decimal"
							selectTextOnFocus
							cursorColor={clay}
							value={answer.raw}
							style={[
								styles.mono,
								{
									flex: 1,
									fontSize: Math.min(88, (width - 110) / (0.61 * Math.max(1, answer.raw.length))),
								},
							]}
							onChangeText={(raw) => {
								setAnswer({ raw });
								setError("");
							}}
							onBlur={() => setEditing(false)}
						/>
					</View>
				) : (
					<Pressable
						accessibilityRole="button"
						disabled={busy}
						accessibilityLabel={
							amount === null
								? "Escribir el monto"
								: `Monto ${amount / 100} soles. Toca para corregir`
						}
						onPress={write}
					>
						<Hero cents={amount} edit={amount !== null} />
					</Pressable>
				)}
			</View>
			<Text style={[styles.hint, { marginTop: 24 }]}>
				{first
					? "Di «gano 2500» o escribe el monto.\nTambién puedes decir los dos: «gano 2500 y hoy tengo 800»."
					: answer.phrase
						? `Dijiste: «${answer.phrase}».`
						: ""}
			</Text>
			<Warning message={answer.raw && "error" in value ? value.error : error} />
			<View className="flex-1 min-h-6" />
			<View style={styles.row} pointerEvents={busy ? "none" : "auto"}>
				{amount === null ? (
					<RoundButton name="keyboard" title="Escribir el monto" onPress={write} />
				) : (
					<RoundButton name="mic" title="Decirlo de nuevo" onPress={speak} />
				)}
				<View className="flex-1">
					<Button
						disabled={busy}
						title={amount === null ? "Hablar" : first ? "Continuar" : "Listo"}
						mic={amount === null}
						onPress={amount === null ? speak : next}
					/>
				</View>
			</View>
			{listening && (
				<Sheet close={() => setListening(false)}>
					<Listening amountOnly close={() => setListening(false)} write={write} heard={dictate} />
				</Sheet>
			)}
		</Screen>
	);
}
