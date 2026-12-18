// What the dock's sheet shows once Quipu has heard or read something: the result, to confirm or fix.
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { readAmount } from "@/lib/amount";
import { ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import {
	addMovements,
	editMovement,
	removeMovements,
	setDemo,
	showToast,
	useDemo,
	splitCents,
} from "@/lib/demo";
import { Icon } from "@/lib/icons";
import {
	Amount,
	AmountInput,
	Button,
	Chip,
	ConceptInput,
	Dot,
	EASE_OUT,
	EnvelopePicker,
	Eyebrow,
	easeOut,
	Heading,
	Help,
	Lead,
	money,
	OfflinePill,
	Quote,
	RowName,
	RowSub,
	RowValue,
	Segmented,
	SheetActions,
	TapRow,
	TextButton,
} from "@/lib/ui";
import { interpret, type Movement, type Spend } from "./interpret";

export type Item = { concept: string; cents: number; kind: Envelope };

/**
 * «Anotado»: the spend is already saved. A new amount or concept is kept at «Listo», and only if the
 * amount is valid; the envelope changes at once.
 */
export function SavedSheet({ id, onClose }: { id: number; onClose: () => void }) {
	const movement = useDemo().movements.find((m) => m.id === id);
	const [amount, setAmount] = useState(movement ? (movement.cents / 100).toFixed(2) : "");
	const [concept, setConcept] = useState(movement?.concept ?? "");
	const [error, setError] = useState("");
	if (!movement || movement.kind === "income" || movement.kind === "extra") return null;

	function done() {
		const read = readAmount(amount);
		if ("error" in read) {
			setError(read.error);
			return;
		}
		editMovement(id, { cents: read.cents, concept: concept.trim() || movement?.concept });
		onClose();
	}

	return (
		<View className="flex-1">
			<View className="mb-1.5 flex-row items-center gap-2">
				<Animated.View
					entering={ZoomIn.duration(360).delay(80).easing(easeOut)}
					className="size-[22px] items-center justify-center rounded-full bg-success"
				>
					<Icon name="check" size={14} colorClassName="accent-popover" />
				</Animated.View>
				<Text className="font-sans-semibold text-[11px] tracking-[1.3px] text-success uppercase">
					Anotado
				</Text>
			</View>
			<AmountInput
				value={amount}
				onChangeText={(text) => {
					setAmount(text);
					setError("");
				}}
			/>
			{error ? <Help warn>{error}</Help> : null}
			<ConceptInput value={concept} onChangeText={setConcept} />
			<EnvelopePicker value={movement.kind} onChange={(kind) => editMovement(id, { kind })} />
			<SheetActions>
				<Button label="Listo" onPress={done} />
				<TextButton
					label="Deshacer"
					onPress={() => {
						onClose();
						removeMovements([id]);
					}}
				/>
			</SheetActions>
		</View>
	);
}

const NEXT_ENVELOPE: Record<Envelope, Envelope> = {
	needs: "wants",
	wants: "savings",
	savings: "needs",
};

/** Several spends in one phrase. Touching one moves it to the next envelope. */
export function MultiSheet({
	items: heard,
	quote,
	onClose,
	onAgain,
}: {
	items: Item[];
	quote: string;
	onClose: () => void;
	onAgain: () => void;
}) {
	const [items, setItems] = useState(heard);
	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			{items.map((item, index) => (
				<TapRow
					key={index}
					label={`${item.concept}, ${money(item.cents)}, sobre ${ENVELOPE_LABELS[item.kind]}. Tocar para cambiar de sobre`}
					onPress={() => {
						void Haptics.selectionAsync();
						setItems(
							items.map((other, at) =>
								at === index ? { ...other, kind: NEXT_ENVELOPE[other.kind] } : other,
							),
						);
					}}
				>
					<View className="min-w-0 flex-1 gap-1">
						<RowName>{item.concept}</RowName>
						<View className="flex-row items-center gap-1.5">
							<Dot envelope={item.kind} />
							<RowSub>{ENVELOPE_LABELS[item.kind]}</RowSub>
							<Icon name="upDown" size={14} colorClassName="accent-muted-foreground" />
						</View>
					</View>
					<RowValue>{money(item.cents)}</RowValue>
				</TapRow>
			))}
			<View className="mt-1.5 flex-row justify-between border-t border-border pt-3.5">
				<Text className="font-sans text-[15px] text-muted-foreground">Total</Text>
				<Text className="font-sans text-[15px] text-foreground tabular-nums">
					{money(items.reduce((total, item) => total + item.cents, 0))}
				</Text>
			</View>
			<SheetActions>
				<Button
					label="Guardar todo"
					onPress={() => {
						const ids = addMovements(items);
						void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
						onClose();
						showToast(`${items.length} gastos anotados`, () => removeMovements(ids));
					}}
				/>
				<TextButton label="Repetir" onPress={onAgain} />
			</SheetActions>
		</View>
	);
}

const INCOME_TYPES: { value: "cycle" | "extra"; label: string }[] = [
	{ value: "cycle", label: "Para este ciclo" },
	{ value: "extra", label: "Extra" },
];

/** An income: for this cycle it is split into the three envelopes; an extra goes whole to Ahorro. */
export function IncomeSheet({
	item,
	onClose,
	onAgain,
}: {
	item: { concept: string; cents: number };
	onClose: () => void;
	onAgain: () => void;
}) {
	const { split } = useDemo();
	const shares = splitCents(item.cents, split);
	const [type, setType] = useState<"cycle" | "extra">("cycle");
	const percents: Record<Envelope, number> = {
		needs: split.needs,
		wants: split.wants,
		savings: 100 - split.needs - split.wants,
	};
	return (
		<View className="flex-1">
			<View className="mb-1.5">
				<Eyebrow>Ingreso</Eyebrow>
			</View>
			<Amount cents={item.cents} size="l" />
			<Text className="mt-1.5 mb-[18px] font-sans text-base text-foreground-soft">
				{item.concept}
			</Text>
			<Segmented options={INCOME_TYPES} value={type} onChange={setType} label="Tipo de ingreso" />
			{type === "cycle" ? (
				<View className="mt-3 gap-2">
					{ENVELOPES.map((envelope) => (
						<View key={envelope} className="flex-row items-center justify-between gap-3">
							<View className="flex-row items-center gap-1.5">
								<Dot envelope={envelope} />
								<Text className="font-sans text-sm text-foreground-soft">
									{ENVELOPE_LABELS[envelope]} · {percents[envelope]}%
								</Text>
							</View>
							<Text className="font-sans text-sm text-success tabular-nums">
								+{money(shares[envelope])}
							</Text>
						</View>
					))}
				</View>
			) : (
				<View className="mt-3">
					<Help>Va completo a tu Ahorro general. No cambia lo que puedes gastar hoy.</Help>
				</View>
			)}
			<SheetActions>
				<Button
					label="Guardar"
					onPress={() => {
						const ids = addMovements([
							{
								concept: item.concept,
								cents: item.cents,
								kind: type === "cycle" ? "income" : "extra",
							},
						]);
						onClose();
						showToast("Ingreso guardado", () => removeMovements(ids));
					}}
				/>
				<TextButton label="Repetir" onPress={onAgain} />
			</SheetActions>
		</View>
	);
}

/** Nothing understood: try again or type it. */
export function ErrorSheet({ onAgain, onType }: { onAgain: () => void; onType: () => void }) {
	return (
		<View className="flex-1">
			<View className="mt-2 mb-4 size-[76px] items-center justify-center self-center rounded-full bg-warning-soft">
				<Icon name="mic" size={30} colorClassName="accent-warning-foreground" />
				<View className="absolute h-0.5 w-11 -rotate-45 rounded-full bg-warning-foreground" />
			</View>
			<Heading center>No te escuché bien</Heading>
			<Lead center>Habla cerca del teléfono o escríbelo.</Lead>
			<SheetActions>
				<Button label="Intentar de nuevo" onPress={onAgain} />
				<TextButton label="Escribir" onPress={onType} />
			</SheetActions>
		</View>
	);
}

/** Without a connection the movement stays on the phone, marked Pendiente. */
export function OfflineSheet({ quote, onClose }: { quote: string; onClose: () => void }) {
	return (
		<View className="flex-1">
			<View className="mt-1 mb-4 self-center">
				<OfflinePill />
			</View>
			<Heading center>Guardado en tu teléfono</Heading>
			<View className="mt-2">
				<Quote center>{quote}</Quote>
			</View>
			<Lead center>Se sincroniza solo cuando vuelva la conexión.</Lead>
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

const WEEKS = [
	{ label: "S1", bar: "h-[38px] w-[30px] rounded-t-lg rounded-b-sm bg-primary-soft" },
	{ label: "S2", bar: "h-[62px] w-[30px] rounded-t-lg rounded-b-sm bg-primary-soft" },
	{ label: "S3", bar: "h-6 w-[30px] rounded-t-lg rounded-b-sm bg-primary-soft" },
	{ label: "S4", bar: "h-20 w-[30px] rounded-t-lg rounded-b-sm bg-primary" },
];

const GROW_Y = {
	from: { opacity: 0, transform: [{ scaleY: 0.15 }] },
	to: { opacity: 1, transform: [{ scaleY: 1 }] },
};

/** Quipu Plus: a question about your money, answered with the amount and the weeks. */
export function AskSheet({ onClose }: { onClose: () => void }) {
	return (
		<View className="flex-1">
			<Quote>¿Cuánto gasté en taxi este mes?</Quote>
			<View className="mt-2 self-center">
				<Amount cents={8650} size="l" />
			</View>
			<View className="mt-2">
				<Lead center>7 viajes · S/ 12.36 en promedio</Lead>
			</View>
			<View
				className="mt-4 mb-1 h-28 flex-row items-end justify-center gap-[26px]"
				accessibilityLabel="Gasto en taxi por semana"
			>
				{WEEKS.map((week, index) => (
					<View key={week.label} className="items-center gap-2">
						<Animated.View
							className={week.bar}
							style={{
								transformOrigin: "bottom",
								animationName: GROW_Y,
								animationDuration: 560,
								animationDelay: index * 45,
								animationTimingFunction: EASE_OUT,
								animationFillMode: "backwards",
							}}
						/>
						<Text className="font-sans text-xs text-muted-foreground">{week.label}</Text>
					</View>
				))}
			</View>
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/** Quipu Plus: after Tambo goes to Gustos, offers to always note it there. */
export function RuleSheet({ onClose }: { onClose: () => void }) {
	return (
		<View>
			<View className="mt-1.5 mb-[18px] flex-row items-center justify-center gap-2.5">
				<Chip label="Tambo" look="soft" />
				<Icon name="chevron" size={20} colorClassName="accent-muted-foreground" />
				<Chip label="Gustos" look="soft" envelope="wants" />
			</View>
			<Heading center>¿Tambo siempre en Gustos?</Heading>
			<Lead center>La próxima vez lo anotamos así, sin preguntar.</Lead>
			<View className="mt-5 gap-1">
				<Button
					label="Siempre"
					onPress={() => {
						setDemo({ tamboRule: true });
						onClose();
						showToast("Regla creada: Tambo va a Gustos");
					}}
				/>
				<TextButton label="Solo esta vez" onPress={onClose} />
			</View>
		</View>
	);
}

const EXAMPLES = ["18.50 tambo gustos", "taxi 12", "café 9.50"];

/** Why the line cannot be saved whole, or "" when it can: Escribir saves all of it or nothing. */
function problemOf(movements: Movement[]): string {
	if (movements.some((movement) => movement.kind === "income"))
		return "Aquí solo anotas gastos. El ingreso anótalo con Hablar.";
	const missing = movements.find((movement) => !movement.amountCents);
	if (!missing) return "";
	return missing.note ? `Falta el monto de ${missing.note}.` : "Falta un monto.";
}

/**
 * Escribir: one line that Quipu reads as you type. With more than one spend in it («taxi 12 y café
 * 9.50») «Guardar» takes them all to the review of several spends.
 */
export function TypeSheet({
	onSave,
	onMany,
}: {
	onSave: (concept: string, cents: number, envelope: Envelope) => void;
	onMany: (items: Item[], quote: string) => void;
}) {
	const [text, setText] = useState("");
	const [envelope, setEnvelope] = useState<Envelope | null>(null);
	const [error, setError] = useState("");
	const movements = interpret(text);
	const problem = problemOf(movements);
	const spends = problem
		? []
		: movements.filter((movement): movement is Spend => movement.kind === "spend");
	const spend = spends.length === 1 ? spends[0] : undefined;
	const cents = spend?.amountCents ?? 0;
	const chosen = envelope ?? spend?.pocket ?? "wants";
	const concept = spend?.note || "Gasto";

	function write(value: string) {
		setText(value);
		setEnvelope(null);
		setError("");
	}

	function save() {
		if (problem) setError(problem);
		else if (spend) onSave(concept, cents, chosen);
		else if (spends.length > 1)
			onMany(
				spends.map((s) => ({
					concept: s.note || "Gasto",
					cents: s.amountCents ?? 0,
					kind: s.pocket,
				})),
				text.trim(),
			);
	}

	return (
		<View className="flex-1">
			<Heading>Escribe tu gasto</Heading>
			<TextInput
				className="mt-3 h-[54px] rounded-[18px] border-[1.5px] border-muted bg-muted px-[18px] font-sans text-base text-foreground focus:border-foreground"
				placeholderTextColorClassName="accent-muted-foreground"
				cursorColorClassName="accent-primary"
				placeholder="Ej.: 18.50 tambo gustos"
				accessibilityLabel="Gasto"
				autoFocus
				autoComplete="off"
				returnKeyType="done"
				value={text}
				onChangeText={write}
				onSubmitEditing={save}
			/>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			{text.trim() ? null : (
				<>
					<View className="mt-3.5">
						<Help>Monto, qué fue y, si quieres, el sobre. Prueba:</Help>
					</View>
					<View className="mt-2.5 flex-row flex-wrap gap-2">
						{EXAMPLES.map((example) => (
							<Chip
								key={example}
								label={example}
								look="small-soft"
								onPress={() => write(example)}
							/>
						))}
					</View>
				</>
			)}
			{spend ? (
				<View className="mt-[18px]">
					<Eyebrow>Gasto</Eyebrow>
					<View className="mt-2 mb-1">
						<Amount cents={cents} size="m" />
					</View>
					<Text className="mt-1.5 mb-3.5 font-sans text-base text-foreground-soft">{concept}</Text>
					<EnvelopePicker value={chosen} onChange={setEnvelope} />
				</View>
			) : null}
			{spends.length > 1 ? (
				<View className="mt-[18px]">
					<Eyebrow>{spends.length} gastos</Eyebrow>
					{spends.map((s, index) => (
						<View key={index} className="min-h-11 flex-row items-center justify-between gap-3">
							<RowName>{s.note || "Gasto"}</RowName>
							<RowValue>{money(s.amountCents ?? 0)}</RowValue>
						</View>
					))}
				</View>
			) : null}
			<SheetActions>
				<Button label="Guardar" waiting={movements.length === 0} onPress={save} />
			</SheetActions>
		</View>
	);
}
