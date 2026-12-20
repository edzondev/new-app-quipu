// What the dock's sheet shows once Quipu has heard or read something: the result, to confirm or fix.
// Nothing is saved before «Guardar».
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate, splitIncome } from "@quipu/backend/shared/format";
import { TOO_MANY_MOVEMENTS } from "@quipu/backend/shared/messages";
import { useStore } from "@tanstack/react-form";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { amountSchema, amountText, parseCents } from "@/lib/amount";
import { ENVELOPE_CENTS, ENVELOPE_LABELS, ENVELOPES, type Envelope } from "@/lib/budget";
import { errorText } from "@/lib/errors";
import { requireConnection, saveForm, useAppForm, useSave } from "@/lib/form";
import { Icon, type IconName } from "@/lib/icons";
import { showToast } from "@/lib/toast";
import {
	Amount,
	Button,
	Chip,
	Dot,
	EnvelopePicker,
	Eyebrow,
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
import { useDebounce } from "@/lib/use-debounce";
import type { Reading, SaidRule } from "./answer-rules";
import { type Movement, problemOf, readyToSave, type Spend } from "./movement-rules";

type Income = Extract<Movement, { kind: "income" }>;

/**
 * Saves the movements, all or none, and leaves a notice with «Deshacer». `bank`: they come from a
 * bank's notice, with its day. That is Quipu Plus, and the server says so.
 */
export function useNote() {
	const add = useMutation(api.transactions.addMovements);
	const remove = useMutation(api.transactions.deleteMovements);
	return async (movements: Movement[], notice: string, bank?: { date: string }) => {
		const ready = readyToSave(movements);
		if ("error" in ready) throw new ConvexError(ready.error);
		const ids = await add({
			movements: ready.movements.map((movement) => ({ ...movement, date: bank?.date })),
			source: bank ? "bank" : undefined,
		});
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
		showToast(notice, async () => {
			await requireConnection();
			await remove({ ids });
		});
	};
}

export function spendNotice(cents: number, envelope: Envelope) {
	return `Anotado: ${money(cents)} en ${ENVELOPE_LABELS[envelope]}`;
}

/** One spend: its amount, concept and envelope can be fixed before «Guardar». */
export function SpendSheet({
	movement,
	onClose,
	onAgain,
}: {
	movement: Spend;
	onClose: () => void;
	onAgain: () => void;
}) {
	const note = useNote();
	const form = useAppForm({
		defaultValues: {
			amount: amountText(movement.amountCents),
			concept: movement.note,
			envelope: movement.envelope,
		},
		onSubmit: async ({ value: { amount, concept, envelope }, formApi }) => {
			const amountCents = parseCents(amount) ?? 0;
			await saveForm(formApi, "amount", async () => {
				await note(
					[{ kind: "spend", envelope, amountCents, note: concept }],
					spendNotice(amountCents, envelope),
				);
				onClose();
			});
		},
	});
	return (
		<View className="flex-1">
			<View className="mb-1.5">
				<Eyebrow>Gasto</Eyebrow>
			</View>
			<form.AppField name="amount" validators={{ onSubmit: amountSchema }}>
				{(field) => <field.AmountField />}
			</form.AppField>
			<form.AppField name="concept">
				{(field) => <field.ConceptField placeholder="Gasto" />}
			</form.AppField>
			<form.AppField name="envelope">{(field) => <field.EnvelopeField />}</form.AppField>
			<SheetActions>
				<form.AppForm>
					<form.SubmitButton label="Guardar" />
				</form.AppForm>
				<TextButton label="Repetir" onPress={onAgain} />
			</SheetActions>
		</View>
	);
}

const NEXT_ENVELOPE: Record<Envelope, Envelope> = {
	needs: "wants",
	wants: "savings",
	savings: "needs",
};

function conceptOf(movement: Movement) {
	return movement.note || (movement.kind === "income" ? "Ingreso" : "Gasto");
}

/**
 * Several movements in one phrase. Touching a spend moves it to the next envelope. An amount the
 * phrase did not say is written in its row.
 */
export function MultiSheet({
	movements: heard,
	quote,
	onClose,
	onAgain,
}: {
	movements: Movement[];
	quote: string;
	onClose: () => void;
	onAgain: () => void;
}) {
	const note = useNote();
	const { save, saving, error } = useSave();
	const [chosen, setChosen] = useState(heard);
	const [typed, setTyped] = useState<Record<number, string>>({});
	// What would be saved now: the envelopes chosen and the amounts written.
	const movements = chosen.map((movement, index) =>
		heard[index]?.amountCents === null
			? { ...movement, amountCents: parseCents(typed[index] ?? "") }
			: movement,
	);
	const spends = movements.filter((movement) => movement.kind === "spend");
	const missing = movements.find((movement) => movement.amountCents === null);

	function moveOn(index: number, spend: Spend) {
		void Haptics.selectionAsync();
		const moved = { ...spend, envelope: NEXT_ENVELOPE[spend.envelope] };
		setChosen(chosen.map((other, at) => (at === index ? moved : other)));
	}

	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			{movements.map((movement, index) => {
				const concept = conceptOf(movement);
				const amount = movement.amountCents === null ? "S/ —" : money(movement.amountCents);
				const written =
					heard[index]?.amountCents === null ? (
						<TextInput
							className={
								error && movement.amountCents === null
									? "h-11 w-[124px] rounded-[14px] border-[1.5px] border-warning-foreground bg-muted px-3.5 text-right font-sans text-base text-foreground tabular-nums"
									: "h-11 w-[124px] rounded-[14px] border-[1.5px] border-muted bg-muted px-3.5 text-right font-sans text-base text-foreground tabular-nums focus:border-foreground"
							}
							placeholder="S/ 0.00"
							placeholderTextColorClassName="accent-muted-foreground"
							cursorColorClassName="accent-primary"
							keyboardType="decimal-pad"
							accessibilityLabel={`Monto de ${concept}`}
							value={typed[index] ?? ""}
							onChangeText={(text) => setTyped({ ...typed, [index]: text })}
						/>
					) : null;
				if (movement.kind === "income") {
					return (
						<View
							key={index}
							className="min-h-[60px] flex-row items-center justify-between gap-3 py-2.5"
						>
							<View className="min-w-0 flex-1 gap-1">
								<RowName>{concept}</RowName>
								<RowSub>{movement.extra ? "Ingreso extra" : "Ingreso"}</RowSub>
							</View>
							{written ?? <RowValue tone="income">+{amount}</RowValue>}
						</View>
					);
				}
				const label = ENVELOPE_LABELS[movement.envelope];
				const envelope = (
					<View className="min-w-0 flex-1 gap-1">
						<RowName>{concept}</RowName>
						<View className="flex-row items-center gap-1.5">
							<Dot envelope={movement.envelope} />
							<RowSub>{label}</RowSub>
							<Icon name="upDown" size={14} colorClassName="accent-muted-foreground" />
						</View>
					</View>
				);
				// With an input in the row, only its left part changes the envelope.
				return written ? (
					<View key={index} className="flex-row items-center gap-3">
						<View className="min-w-0 flex-1">
							<TapRow
								label={`${concept}, sin monto, sobre ${label}. Tocar para cambiar de sobre`}
								onPress={() => moveOn(index, movement)}
							>
								{envelope}
							</TapRow>
						</View>
						{written}
					</View>
				) : (
					<TapRow
						key={index}
						label={`${concept}, ${amount}, sobre ${label}. Tocar para cambiar de sobre`}
						onPress={() => moveOn(index, movement)}
					>
						{envelope}
						<RowValue>{amount}</RowValue>
					</TapRow>
				);
			})}
			<View className="mt-1.5 flex-row justify-between border-t border-border pt-3.5">
				<Text className="font-sans text-[15px] text-muted-foreground">Total</Text>
				<Text className="font-sans text-[15px] text-foreground tabular-nums">
					{money(spends.reduce((total, spend) => total + (spend.amountCents ?? 0), 0))}
				</Text>
			</View>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : missing ? (
				<View className="mt-2">
					<Help>Escribe el monto de {conceptOf(missing)} para guardarlo.</Help>
				</View>
			) : null}
			<SheetActions>
				<Button
					label="Guardar todo"
					waiting={saving}
					onPress={() =>
						save(async () => {
							const what = spends.length === movements.length ? "gastos" : "movimientos";
							await note(movements, `${movements.length} ${what} anotados`);
							onClose();
						})
					}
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
	movement,
	onClose,
	onAgain,
}: {
	movement: Income;
	onClose: () => void;
	onAgain: () => void;
}) {
	const note = useNote();
	const [type, setType] = useState<"cycle" | "extra">(movement.extra ? "extra" : "cycle");
	const form = useAppForm({
		defaultValues: { amount: amountText(movement.amountCents) },
		onSubmit: async ({ value, formApi }) => {
			const amountCents = parseCents(value.amount) ?? 0;
			const extra = type === "extra" ? (movement.extra ?? "other") : null;
			await saveForm(formApi, "amount", async () => {
				await note([{ ...movement, amountCents, extra }], "Ingreso guardado");
				onClose();
			});
		},
	});
	const cents = useStore(form.store, (state) => parseCents(state.values.amount)) ?? 0;
	return (
		<View className="flex-1">
			<View className="mb-1.5">
				<Eyebrow>Ingreso</Eyebrow>
			</View>
			<form.AppField name="amount" validators={{ onSubmit: amountSchema }}>
				{(field) =>
					// Said without an amount, it is written here: without it there is nothing to save.
					movement.amountCents === null ? (
						<field.AmountField />
					) : (
						<>
							<Amount cents={movement.amountCents} size="l" />
							<field.FieldError />
						</>
					)
				}
			</form.AppField>
			<Text className="mt-1.5 mb-[18px] font-sans text-base text-foreground-soft">
				{conceptOf(movement)}
			</Text>
			<IncomeType value={type} onChange={setType} cents={cents} />
			<SheetActions>
				<form.AppForm>
					<form.SubmitButton label="Guardar" />
				</form.AppForm>
				<TextButton label="Repetir" onPress={onAgain} />
			</SheetActions>
		</View>
	);
}

/** «Para este ciclo» shows what each envelope gets; «Extra» says it goes whole to Ahorro. */
export function IncomeType({
	value,
	onChange,
	cents,
}: {
	value: "cycle" | "extra";
	onChange: (type: "cycle" | "extra") => void;
	cents: number;
}) {
	const [today] = useState(() => getLimaDate());
	const split = useQuery(api.balances.getHome, { today })?.split;
	return (
		<>
			<Segmented options={INCOME_TYPES} value={value} onChange={onChange} label="Tipo de ingreso" />
			{value === "extra" ? (
				<View className="mt-3">
					<Help>Va completo a tu Ahorro general. No cambia lo que puedes gastar hoy.</Help>
				</View>
			) : split ? (
				<View className="mt-3 gap-2">
					{ENVELOPES.map((envelope) => (
						<View key={envelope} className="flex-row items-center justify-between gap-3">
							<View className="flex-row items-center gap-1.5">
								<Dot envelope={envelope} />
								<Text className="font-sans text-sm text-foreground-soft">
									{ENVELOPE_LABELS[envelope]} · {split[envelope]}%
								</Text>
							</View>
							<Text className="font-sans text-sm text-success tabular-nums">
								+{money(splitIncome(cents, split)[ENVELOPE_CENTS[envelope]])}
							</Text>
						</View>
					))}
				</View>
			) : null}
		</>
	);
}

/** Nothing understood, or the phrase could not be read (`message` says why): try again or type it. */
export function ErrorSheet({
	message,
	onAgain,
	onType,
}: {
	message?: string;
	onAgain: () => void;
	onType: () => void;
}) {
	const tooMany = message === TOO_MANY_MOVEMENTS;
	return (
		<View className="flex-1">
			<ErrorMark icon={tooMany ? "list" : "mic"} crossed={!tooMany} />
			<Heading center>
				{tooMany ? "Son demasiados a la vez" : message ? "No pudimos leerlo" : "No te escuché bien"}
			</Heading>
			<Lead center>{message ?? "Habla cerca del teléfono o escríbelo."}</Lead>
			<SheetActions>
				<Button label="Intentar de nuevo" onPress={onAgain} />
				<TextButton label="Escribir" onPress={onType} />
			</SheetActions>
		</View>
	);
}

/** q-err: the amber circle of what could not be done, its icon crossed out when `crossed`. */
function ErrorMark({ icon, crossed }: { icon: IconName; crossed?: boolean }) {
	return (
		<View className="mt-2 mb-4 size-[76px] items-center justify-center self-center rounded-full bg-warning-soft">
			<Icon name={icon} size={30} colorClassName="accent-warning-foreground" />
			{crossed ? (
				<View className="absolute h-0.5 w-11 -rotate-45 rounded-full bg-warning-foreground" />
			) : null}
		</View>
	);
}

/** A question Quipu does not answer yet: what it does answer. */
export function NoAnswerSheet({ onClose }: { onClose: () => void }) {
	return (
		<View className="flex-1">
			<ErrorMark icon="chat" crossed />
			<Heading center>Eso aún no lo respondo</Heading>
			<Lead center>Pregúntame cuánto gastaste, te entró, ahorraste o te queda.</Lead>
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/** The phrases of the day are used up: tomorrow they are back. */
export function LimitSheet({ onClose }: { onClose: () => void }) {
	return (
		<View className="flex-1">
			<View className="mt-2 mb-4 size-[76px] items-center justify-center self-center rounded-full bg-warning-soft">
				<Icon name="clock" size={30} colorClassName="accent-warning-foreground" />
			</View>
			<Heading center>Por hoy llegaste al límite</Heading>
			<Lead center>Mañana puedes seguir anotando por voz o escribiendo.</Lead>
			<SheetActions>
				<Button label="Entendido" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

/** Without a connection there is nothing to read the phrase with, so nothing is noted. */
export function OfflineSheet({ onClose }: { onClose: () => void }) {
	return (
		<View className="flex-1">
			<View className="mt-1 mb-4 self-center">
				<OfflinePill />
			</View>
			<Lead center>Inténtalo cuando vuelva.</Lead>
			<SheetActions>
				<Button label="Listo" onPress={onClose} />
			</SheetActions>
		</View>
	);
}

const EXAMPLES = ["18.50 tambo gustos", "taxi 12", "café 9.50"];
/** The pause in typing after which the line is read. */
const PAUSE_MS = 500;

/**
 * Escribir: one line that the AI reads at each pause. With more than one spend in it («taxi 12 y café
 * 9.50») «Guardar» takes them all to the review of several spends. A question is answered only at
 * «Preguntar», so reading it while typing does not use one of the month's; a rule goes to confirm.
 */
export function TypeSheet({
	onClose,
	onMany,
	onAsk,
	onRule,
}: {
	onClose: () => void;
	onMany: (movements: Movement[], quote: string) => void;
	/** Answers the question, or says why not. What has no sheet of its own is thrown. */
	onAsk: (quote: string) => Promise<void>;
	onRule: (rule: SaidRule, quote: string) => void;
}) {
	const interpret = useAction(api.interpreter.interpret);
	const note = useNote();
	const { save, saving, error, setError } = useSave();
	const [text, setText] = useState("");
	const [envelope, setEnvelope] = useState<Envelope | null>(null);
	const [read, setRead] = useState<{ line: string; reading: Reading } | null>(null);
	const [asked, setAsked] = useState("");
	// The line on screen, for the answers that come late.
	const latest = useRef("");
	const pause = useDebounce(PAUSE_MS);
	const line = text.trim();
	// What was read of another line says nothing about this one: it is neither shown nor saved.
	const reading = read?.line === line ? read.reading : undefined;
	const movements = reading?.kind === "movements" ? reading.movements : [];
	const question = reading?.kind === "question";
	const rule = reading?.kind === "rule" ? reading.rule : undefined;
	const waiting = line !== "" && asked === line && read?.line !== line && !error;
	const understoodNothing = reading?.kind === "movements" && movements.length === 0;
	const problem = problemOf(movements);
	const spends = problem ? [] : movements.filter((movement) => movement.kind === "spend");
	const spend = spends.length === 1 ? spends[0] : undefined;

	async function readLine(phrase: string) {
		setError("");
		setAsked(phrase);
		try {
			await requireConnection();
			const reading = await interpret({ text: phrase, preview: true });
			if (latest.current === phrase) setRead({ line: phrase, reading });
		} catch (caught) {
			if (latest.current === phrase) setError(errorText(caught));
		}
	}

	/** The line goes to the AI once the person stops typing, not at each letter. */
	function write(value: string) {
		const next = value.trim();
		setText(value);
		// Keyboards add a space after a word: it is the same line, already read or on its way.
		if (next === latest.current && !error) return;
		latest.current = next;
		setEnvelope(null);
		setError("");
		pause.cancel();
		if (next && next !== read?.line) pause.run(() => void readLine(next));
	}

	function submit() {
		if (read?.line !== line) {
			// It could not be read: «Guardar» asks again. Still in the pause: the keyboard's key skips it.
			if (error) void readLine(line);
			else pause.flush();
			return;
		}
		// The keyboard's key does not wait like the button: nothing is saved or asked twice.
		if (saving) return;
		if (question) {
			void save(() => onAsk(line));
			return;
		}
		if (rule) {
			onRule(rule, line);
			return;
		}
		if (problem) {
			setError(problem);
			return;
		}
		if (!spend) {
			if (spends.length > 1) onMany(spends, line);
			return;
		}
		const chosen = { ...spend, envelope: envelope ?? spend.envelope };
		void save(async () => {
			await note([chosen], spendNotice(chosen.amountCents ?? 0, chosen.envelope));
			onClose();
		});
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
				maxLength={300}
				value={text}
				onChangeText={write}
				onSubmitEditing={submit}
			/>
			{error ? (
				<View className="mt-2">
					<Help warn>{error}</Help>
				</View>
			) : null}
			{line && !understoodNothing ? null : (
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
								onPress={() => {
									// A whole phrase: there is no typing to wait for.
									write(example);
									pause.flush();
								}}
							/>
						))}
					</View>
				</>
			)}
			{waiting ? (
				<View className="mt-[18px]">
					<Eyebrow>Entendiendo…</Eyebrow>
				</View>
			) : null}
			{question ? (
				<View className="mt-[18px] gap-2">
					<Eyebrow>Pregunta</Eyebrow>
					<Help>Toca «Preguntar» para ver la respuesta.</Help>
				</View>
			) : null}
			{spend ? (
				<View className="mt-[18px]">
					<Eyebrow>Gasto</Eyebrow>
					<View className="mt-2 mb-1">
						<Amount cents={spend.amountCents ?? 0} size="m" />
					</View>
					<Text className="mt-1.5 mb-3.5 font-sans text-base text-foreground-soft">
						{conceptOf(spend)}
					</Text>
					<EnvelopePicker value={envelope ?? spend.envelope} onChange={setEnvelope} />
				</View>
			) : null}
			{spends.length > 1 ? (
				<View className="mt-[18px]">
					<Eyebrow>{spends.length} gastos</Eyebrow>
					{spends.map((s, index) => (
						<View key={index} className="min-h-11 flex-row items-center justify-between gap-3">
							<RowName>{conceptOf(s)}</RowName>
							<RowValue>{money(s.amountCents ?? 0)}</RowValue>
						</View>
					))}
				</View>
			) : null}
			<SheetActions>
				<Button
					label={question ? "Preguntar" : "Guardar"}
					waiting={saving || (movements.length === 0 && !question && !rule && !error)}
					onPress={submit}
				/>
			</SheetActions>
		</View>
	);
}
