import { api } from "@quipu/backend/convex/_generated/api";
import { ENVELOPE_LABELS, NOTE_MAX_LENGTH } from "@quipu/backend/shared/budget";
import { useConvexConnectionState, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useRef, useState } from "react";
import {
	Keyboard,
	Pressable,
	Text,
	TextInput,
	useWindowDimensions,
	Vibration,
	View,
} from "react-native";
import { type Draft, draftFrom, expenseArgs } from "./draft";
import { Heading, Listening, Sheet, Understanding } from "./speech";
import {
	Button,
	card,
	clay,
	colors,
	envelopes,
	Icon,
	ink,
	muted,
	styles,
	track,
	Warning,
} from "./ui";

type Mode = "voice" | "line" | "understanding" | "review";
export function ExpenseSheet({ initial, close }: { initial: "voice" | "line"; close: () => void }) {
	const [mode, setMode] = useState<Mode>(initial);
	const [phrase, setPhrase] = useState("");
	const [draft, setDraft] = useState<Draft | null>(null);
	const [error, setError] = useState("");
	const [saving, setSaving] = useState(false);
	const { isWebSocketConnected } = useConvexConnectionState();
	const addExpense = useMutation(api.transactions.addExpense);
	function cancel() {
		if (!saving) close();
	}
	function write() {
		setPhrase("");
		setDraft(null);
		setError("");
		setMode("line");
	}
	function fill(text: string) {
		setPhrase(text);
		const result = draftFrom(text);
		if ("error" in result) {
			setDraft(null);
			setError(result.error);
			return;
		}
		setDraft(text.trim() ? result : null);
		setError("");
	}
	function review() {
		Keyboard.dismiss();
		setMode(draft ? "review" : "line");
	}
	async function save() {
		if (!draft || saving) return;
		const args = expenseArgs(draft);
		if ("error" in args) {
			setError(args.error);
			return;
		}
		if (!isWebSocketConnected) {
			setError("Sin conexión");
			return;
		}
		setSaving(true);
		setError("");
		Vibration.vibrate(30);
		try {
			await addExpense(args);
			close();
		} catch (cause) {
			setError(
				cause instanceof ConvexError && typeof cause.data === "string"
					? cause.data
					: "Algo salió mal. Inténtalo otra vez.",
			);
			setSaving(false);
		}
	}
	const line = mode === "line";
	return (
		<Sheet close={cancel}>
			{mode === "voice" ? (
				<Listening
					close={cancel}
					write={write}
					heard={(text) => {
						fill(text);
						setMode("understanding");
					}}
				/>
			) : mode === "understanding" ? (
				<Understanding phrase={phrase} close={cancel} done={review} />
			) : (
				<>
					{line ? (
						<>
							<Heading title="Escribir en una línea" close={cancel} />
							<View
								style={[
									styles.row,
									{ backgroundColor: card, height: 60, paddingLeft: 20 },
									{
										borderRadius: 30,
										borderWidth: 2,
										borderColor: ink,
										paddingRight: 8,
										marginTop: 8,
									},
								]}
							>
								<TextInput
									autoFocus
									accessibilityLabel="Escribir en una línea"
									placeholder="18.50 tambo gustos"
									placeholderTextColor={muted}
									cursorColor={clay}
									onChangeText={fill}
									value={phrase}
									editable={!saving}
									returnKeyType="go"
									onSubmitEditing={() => {
										if (draft) review();
									}}
									style={[styles.text, { flex: 1, fontSize: 18, fontFamily: "Manrope500" }]}
								/>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel="Revisar gasto"
									disabled={!draft || saving}
									onPress={review}
									style={[
										styles.center,
										{ width: 44, height: 44, borderRadius: 22, backgroundColor: clay },
									]}
								>
									<Icon name="arrow" size={22} />
								</Pressable>
							</View>
							<Text style={[styles.hint, { marginTop: 10, marginHorizontal: 4, marginBottom: 12 }]}>
								Monto, concepto y sobre, en cualquier orden.
							</Text>
						</>
					) : null}
					{draft ? (
						<Editor
							key={mode}
							draft={draft}
							update={(change) => {
								setDraft({ ...draft, ...change });
								setError("");
							}}
							line={line}
							saving={saving}
							close={cancel}
							error={error}
							save={save}
							repeat={() => {
								Keyboard.dismiss();
								setError("");
								setMode("voice");
							}}
						/>
					) : (
						<Warning message={error} />
					)}
				</>
			)}
		</Sheet>
	);
}
type EditorProps = {
	draft: Draft;
	update: (change: Partial<Draft>) => void;
	line: boolean;
	saving: boolean;
	close: () => void;
	error: string;
	save: () => void;
	repeat: () => void;
};
function Editor({ draft, update, line, saving, close, error, save, repeat }: EditorProps) {
	const [focus, setFocus] = useState(false);
	const amount = useRef<React.ComponentRef<typeof TextInput>>(null);
	const { width } = useWindowDimensions();
	const size = Math.min(56, (width - 110) / (0.6 * Math.max(1, draft.raw.length)));
	return (
		<>
			{!line && !focus && <Heading title="Entendí esto" close={close} />}
			<View style={{ marginTop: 10 }}>
				<Text
					accessibilityLabel="Tipo: Gasto"
					style={[styles.text, { fontSize: 14, lineHeight: 44 }]}
				>
					Gasto
				</Text>
				<View
					style={[
						styles.row,
						{
							alignSelf: "flex-start",
							gap: 8,
							backgroundColor: focus ? "#FDE2D0" : "transparent",
							borderRadius: 16,
							paddingHorizontal: 10,
							marginLeft: -10,
							marginTop: 2,
							minHeight: 64,
						},
					]}
				>
					<Pressable accessible={false} onPress={() => amount.current?.focus()}>
						<Text style={[styles.mono, { color: muted, fontSize: 22 }]}>S/</Text>
					</Pressable>
					<TextInput
						ref={amount}
						accessibilityLabel="Monto en soles"
						autoFocus={!line && !draft.raw}
						selectTextOnFocus
						inputMode="decimal"
						editable={!saving}
						onFocus={() => setFocus(true)}
						onBlur={() => setFocus(false)}
						cursorColor={clay}
						value={draft.raw}
						onChangeText={(raw) => update({ raw })}
						style={[
							styles.mono,
							{
								fontSize: size,
								letterSpacing: -size * 0.04,
								minWidth: 100,
								minHeight: 64,
								padding: 0,
							},
						]}
					/>
				</View>
				<TextInput
					accessibilityLabel="Concepto"
					editable={!saving}
					maxLength={NOTE_MAX_LENGTH}
					value={draft.concept}
					placeholder="Concepto"
					placeholderTextColor={muted}
					onChangeText={(concept) => update({ concept })}
					cursorColor={clay}
					style={{
						color: ink,
						fontFamily: "Fraunces400",
						fontSize: 22,
						minHeight: 44,
						padding: 0,
						marginTop: 2,
					}}
				/>
				<View
					accessibilityRole="radiogroup"
					accessibilityLabel="Sobre"
					style={[
						styles.row,
						{ backgroundColor: track, marginTop: 20, padding: 3, borderRadius: 25, gap: 2 },
					]}
				>
					{envelopes.map((envelope) => {
						const selected = draft.envelope === envelope;
						return (
							<Pressable
								key={envelope}
								accessibilityRole="radio"
								accessibilityState={{ checked: selected }}
								disabled={saving}
								onPress={() => update({ envelope })}
								style={[
									styles.row,
									styles.center,
									{ flex: 1, gap: 7, minHeight: 44, borderRadius: 22 },
									selected && { backgroundColor: card, boxShadow: "0 1px 3px #1D16101F" },
								]}
							>
								<View style={[styles.dot, { backgroundColor: colors[envelope] }]} />
								<Text
									adjustsFontSizeToFit
									numberOfLines={1}
									style={[
										styles.text,
										{ fontSize: 13.5, color: selected ? ink : muted, flexShrink: 1 },
									]}
								>
									{ENVELOPE_LABELS[envelope]}
								</Text>
							</Pressable>
						);
					})}
				</View>
				<Warning message={error} />
				<View style={[styles.row, { marginTop: line || focus ? 14 : 18 }]}>
					<View className="flex-1">
						<Button title="Guardar" disabled={saving} onPress={save} />
					</View>
					{!line && <Button secondary mic title="Repetir" disabled={saving} onPress={repeat} />}
				</View>
			</View>
		</>
	);
}
