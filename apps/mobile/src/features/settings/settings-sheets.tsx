import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { formatCents, NAME_MAX_LENGTH, sumAmounts, wholeSoles } from "@quipu/backend/shared/budget";
import {
	type Cadence,
	type CycleStartDay,
	isValidSplit,
	parseStartDay,
	type Split,
} from "@quipu/backend/shared/plan";
import { getSplitPreview } from "@quipu/backend/shared/preview";
import {
	DEFAULT_START_DAY,
	describeCycleChange,
	getStartDayLabel,
} from "@quipu/backend/shared/start-day";
import { useMutation } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { FieldError } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import { TextField } from "@/components/ui/text-field";
import { CODE_LENGTH, otpDigits } from "@/features/auth/validation";
import {
	CADENCE_LABELS,
	CADENCE_ORDER,
	currentCycleText,
	type Cycle,
} from "@/features/cycle/cycle-days";
import { DayList } from "@/features/cycle/day-list";
import { DayRow } from "@/features/cycle/day-row";
import { SplitFields } from "@/features/cycle/split-fields";
import { DEFAULT_SPACE_NAME } from "@/features/household/invite";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { finishDeletionSignOut } from "./sign-out";

function CadenceChips({
	cadence,
	onChange,
}: {
	cadence: Cadence;
	onChange: (cadence: Cadence) => void;
}) {
	return (
		<Chips
			options={CADENCE_LABELS}
			selectedIndex={CADENCE_ORDER.indexOf(cadence)}
			onChange={(index) => onChange(CADENCE_ORDER[index])}
		/>
	);
}

function isSameCycle(a: Cycle, b: Cycle) {
	return a.cadence === b.cadence && a.cycleStartDay === b.cycleStartDay;
}

type CycleProps = {
	/** The cycle that applies now. */
	cycle: Cycle;
	/** A change saved for the next cycle, if there is one: the form starts from it. */
	nextCycle: Cycle | null;
	currentEndDate: string;
	onSave: (cycle: Cycle) => void;
};

// The sheet unmounts its content when it closes: each opening starts from the saved cycle.
function CycleForm({
	cycle,
	nextCycle,
	currentEndDate,
	onSave,
	onClose,
}: CycleProps & { onClose: () => void }) {
	const start = nextCycle ?? cycle;
	const [cadence, setCadence] = useState(start.cadence);
	const [day, setDay] = useState<CycleStartDay>(start.cycleStartDay);
	const [picking, setPicking] = useState(false);

	if (picking) {
		return (
			<DayList
				cadence={cadence}
				value={day}
				onPick={(picked) => {
					setDay(picked);
					setPicking(false);
				}}
			/>
		);
	}

	const next = { cadence, cycleStartDay: day };
	const unchanged = isSameCycle(next, start);

	return (
		<View>
			<SheetHeader title="Tu ciclo" />
			<Text className="mt-1.5 text-sm leading-[21px] text-muted-foreground">
				Ahora: {currentCycleText(cycle)}.
			</Text>
			<View className="mt-4">
				<CadenceChips
					cadence={cadence}
					onChange={(picked) => {
						setCadence(picked);
						setDay(parseStartDay(DEFAULT_START_DAY[picked]));
					}}
				/>
			</View>
			<View className="mt-3">
				<DayRow
					label="Te pagan"
					value={getStartDayLabel(cadence, day)}
					accessibilityLabel={`Te pagan ${getStartDayLabel(cadence, day)}. Cambiar`}
					onPress={() => setPicking(true)}
				/>
			</View>
			{/* Going back to the cycle that applies now clears the pending change: nothing to explain. */}
			{isSameCycle(next, cycle) ? null : (
				<View className="mt-3.5">
					<Notice>{describeCycleChange(next, currentEndDate)}</Notice>
				</View>
			)}
			<View className="mt-[18px] mb-2">
				<Button
					label="Guardar"
					disabled={unchanged}
					onPress={() => {
						onSave(next);
						onClose();
					}}
				/>
			</View>
		</View>
	);
}

export function CycleSheet({
	isPresented,
	onDismiss,
	...form
}: CycleProps & { isPresented: boolean; onDismiss: () => void }) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<CycleForm {...form} onClose={onDismiss} />
		</BottomSheet>
	);
}

type Home = FunctionReturnType<typeof api.balances.getHome>;

type SplitProps = {
	home: Home;
	/** Nuestro espacio speaks to both: «les queda». */
	space: "personal" | "household";
	onSave: (split: Split) => void;
};

// The sheet unmounts its content when it closes: each opening starts from the saved split.
function SplitForm({ home, space, onSave, onClose }: SplitProps & { onClose: () => void }) {
	const [split, setSplit] = useState<Split>(home.split);
	// The same function the server runs, so what is promised here is what Inicio shows after saving.
	const preview = isValidSplit(split)
		? getSplitPreview({
				envelopes: home,
				reserved: home.reserved,
				split,
				spentTodayCents: home.spentTodayCents,
				daysLeft: home.daysLeft,
			})
		: null;

	return (
		<View>
			<SheetHeader
				title="Editar reparto"
				sub={`Ingreso a repartir: S/ ${wholeSoles(sumAmounts(home))}`}
			/>
			<SplitFields split={split} amounts={preview?.envelopes ?? home} onChange={setSplit} />
			{preview ? (
				<Text className="mt-4 text-sm text-foreground">
					Con este reparto, {space === "household" ? "les" : "te"} queda hoy{" "}
					<Text className="font-mono font-semibold">S/ {formatCents(preview.leftCents)}</Text>.
				</Text>
			) : (
				<View className="mt-2.5">
					<FieldError>Los tres sobres tienen que sumar 100%.</FieldError>
				</View>
			)}
			<Text className="mt-2 text-[13px] text-muted-foreground">
				Aplica desde hoy. Lo ya gastado no cambia.
			</Text>
			<View className="mt-[18px] mb-2">
				<Button
					label="Guardar reparto"
					disabled={!preview}
					onPress={() => {
						onSave(split);
						onClose();
					}}
				/>
			</View>
		</View>
	);
}

export function SplitSheet({
	isPresented,
	onDismiss,
	...form
}: SplitProps & { isPresented: boolean; onDismiss: () => void }) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<SplitForm {...form} onClose={onDismiss} />
		</BottomSheet>
	);
}

type Content = {
	email: string;
	date: string;
	lines: string[];
	stillPaying: boolean;
	onClose: () => void;
};

// The sheet unmounts its content when it closes: each opening starts at the notice.
function DeleteContent({ email, date, lines, stillPaying, onClose }: Content) {
	const [step, setStep] = useState<"notice" | "code">("notice");
	const [code, setCode] = useState("");
	const send = useMutation({ mutationFn: useConvexMutation(api.accountDeletion.requestCode) });
	const sendOnce = useSingleFlight(send.mutateAsync);
	const confirmCode = useConvexMutation(api.accountDeletion.confirm);
	const confirm = useMutation({
		// Signing out in here keeps «Eliminando…» until the app goes back to sign-in.
		mutationFn: async (otp: string) => {
			const result = await confirmCode({ code: otp });
			// A wrong or expired code comes back as a result: an error shows it like any other.
			if (!result.ok) throw new ConvexError(result.error);
			await finishDeletionSignOut();
		},
	});
	const confirmOnce = useSingleFlight(confirm.mutateAsync);
	const codeError = confirm.error
		? readError(confirm.error, "No pudimos eliminar tu cuenta. Intenta de nuevo.")
		: null;

	async function sendCode() {
		if (await sendOnce({})) setStep("code");
	}

	if (step === "code") {
		return (
			<View>
				<Text className="text-3xl font-semibold text-foreground">Revisa tu correo</Text>
				<Text className="mt-2 text-sm text-muted-foreground">
					Escribe el código que enviamos a{" "}
					<Text className="font-semibold text-foreground">{email}</Text>.
				</Text>
				<Text className="mt-5 text-xs text-muted-foreground">Código</Text>
				<TextField
					value={code}
					onChangeText={(text) => {
						setCode(otpDigits(text));
						confirm.reset();
					}}
					keyboardType="number-pad"
					autoComplete="one-time-code"
					autoFocus
					accessibilityLabel="Código de 6 dígitos"
					testID="delete-code-input"
				/>
				<FieldError>{codeError}</FieldError>
				<Text className="mt-2 text-[13px] text-muted-foreground">Vence en 5 minutos.</Text>
				<View className="mt-5 gap-2">
					<Button
						label={confirm.isPending ? "Eliminando…" : "Eliminar cuenta"}
						variant="warning"
						disabled={code.length < CODE_LENGTH || confirm.isPending}
						onPress={() => void confirmOnce(code)}
						testID="delete-confirm"
					/>
					<Button label="Cancelar" variant="secondary" onPress={onClose} />
				</View>
			</View>
		);
	}

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Eliminar tu cuenta</Text>
			<Text className="mt-2 text-sm text-muted-foreground">
				El {date} borraremos tu cuenta y tus datos en Quipu. Hasta ese día puedes cancelar.
			</Text>
			<View className="mt-4 gap-2">
				{lines.map((line) => (
					<Text key={line} className="text-sm text-foreground">
						{line}
					</Text>
				))}
			</View>
			{stillPaying ? (
				<View className="mt-4 gap-1">
					<Text className="text-sm font-semibold text-foreground">Tu Quipu Plus sigue activo.</Text>
					<Text className="text-sm text-muted-foreground">
						Cancélalo aparte para que no se te cobre.
					</Text>
					<View className="mt-2">
						<Button
							label="Administrar suscripción"
							variant="secondary"
							onPress={() => {
								onClose();
								router.push("/plan");
							}}
						/>
					</View>
				</View>
			) : null}
			<FieldError>
				{send.error
					? readError(send.error, "No pudimos enviar el código. Intenta de nuevo.")
					: null}
			</FieldError>
			<View className="mt-6 gap-2">
				<Button
					label={send.isPending ? "Enviando…" : "Enviar código"}
					variant="warning"
					disabled={send.isPending}
					onPress={() => void sendCode()}
				/>
				<Button label="Cancelar" variant="secondary" onPress={onClose} />
			</View>
		</View>
	);
}

export function DeleteSheet({
	isPresented,
	onDismiss,
	...content
}: { isPresented: boolean; onDismiss: () => void } & Omit<Content, "onClose">) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<DeleteContent {...content} onClose={onDismiss} />
		</BottomSheet>
	);
}

// The sheet unmounts its content when it closes: each opening starts from the saved name.
function NameForm({
	name,
	suggestions,
	onSave,
	onClose,
}: {
	name: string | null;
	suggestions: string[];
	onSave: (name: string | null) => void;
	onClose: () => void;
}) {
	const [text, setText] = useState(name ?? "");
	const [tooLong, setTooLong] = useState(false);

	function save() {
		const clean = text.trim();
		if (clean.length > NAME_MAX_LENGTH) {
			setTooLong(true);
			return;
		}
		onSave(clean === "" ? null : clean);
		onClose();
	}

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Nombre del espacio</Text>
			<Text className="mt-1 text-sm text-muted-foreground">Lo ven los dos.</Text>
			<Text className="mt-5 text-xs text-muted-foreground">Nombre</Text>
			<TextField
				value={text}
				onChangeText={(value) => {
					setText(value);
					setTooLong(false);
				}}
				placeholder={DEFAULT_SPACE_NAME}
				accessibilityLabel="Nombre"
			/>
			{tooLong ? (
				<Text accessibilityRole="alert" className="mt-2 text-[13px] text-warning-foreground">
					El nombre tiene máximo 40 caracteres.
				</Text>
			) : null}
			<View className="mt-4">
				<Chips
					options={suggestions}
					selectedIndex={suggestions.indexOf(text)}
					onChange={(index) => {
						setText(suggestions[index]);
						setTooLong(false);
					}}
				/>
			</View>
			<View className="mt-5">
				<Button label="Guardar" onPress={save} />
			</View>
		</View>
	);
}

export function SpaceNameSheet({
	isPresented,
	onDismiss,
	name,
	partnerName,
	myName,
	onSave,
}: {
	isPresented: boolean;
	onDismiss: () => void;
	name: string | null;
	partnerName: string | null;
	myName: string;
	onSave: (name: string | null) => void;
}) {
	const suggestions = [
		DEFAULT_SPACE_NAME,
		"Casa",
		...(partnerName ? [`${myName} y ${partnerName}`] : []),
	];

	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<NameForm name={name} suggestions={suggestions} onSave={onSave} onClose={onDismiss} />
		</BottomSheet>
	);
}
