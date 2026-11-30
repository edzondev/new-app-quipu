import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { type EnvelopeAmounts, splitIncome, toCents } from "@quipu/backend/shared/budget";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { NAME_MAX } from "@quipu/backend/shared/name";
import {
	cycleStepSchema,
	nameStepSchema,
	splitStepSchema,
	todayStepSchema,
} from "@quipu/backend/shared/onboarding-schemas";
import type { Split } from "@quipu/backend/shared/plan";
import {
	DEFAULT_START_DAY,
	describePayday,
	FREQUENCIES,
	type Frequency,
	FREQUENCY_LABELS,
	getCyclePlan,
	getStartDayLabel,
	getStartDayTitle,
	isFrequency,
} from "@quipu/backend/shared/start-day";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Redirect } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { BackHandler, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AngleLeft from "reicon-react-native/icons/AngleLeft";
import Check from "reicon-react-native/icons/Check";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { DayList } from "@/features/cycle/day-list";
import { DayRow } from "@/features/cycle/day-row";
import { SplitFields } from "@/features/cycle/split-fields";
import { MoneyField } from "@/features/onboarding/money-field";
import { enter } from "@/lib/motion";
import { readError } from "@/lib/read-error";
import { useThemeColor } from "@/lib/use-theme-color";

const STEPS = [1, 2, 3, 4] as const;
const DEFAULT_SPLIT: Split = { needs: 50, wants: 30, savings: 20 };

const FREQUENCY_TEST_IDS: Record<Frequency, string> = {
	monthly: "onboarding-pay-monthly",
	biweekly: "onboarding-pay-biweekly",
	weekly: "onboarding-pay-weekly",
	variable: "onboarding-pay-none",
};

function StepHeader({ step, onBack }: { step: 1 | 2 | 3 | 4; onBack: () => void }) {
	const muted = useThemeColor("--color-muted-foreground");

	return (
		<View className="px-6 pt-3.5">
			<View
				className="flex-row gap-1.5"
				accessibilityRole="progressbar"
				accessibilityLabel={`Paso ${step} de 4`}
			>
				{STEPS.map((index) => (
					<View
						key={index}
						className={`h-1 flex-1 rounded-full ${index <= step ? "bg-foreground" : "bg-border"}`}
					/>
				))}
			</View>
			<View className="mt-1 min-h-11 flex-row items-center justify-between">
				{step > 1 ? (
					<Pressable
						accessibilityRole="button"
						onPress={onBack}
						testID="onboarding-back"
						className="min-h-11 flex-row items-center gap-1 active:opacity-60"
					>
						<AngleLeft size={16} color={muted} />
						<Text className="text-xs text-muted-foreground">Volver</Text>
					</Pressable>
				) : null}
				<Text className="text-xs text-muted-foreground">{step} de 4</Text>
			</View>
		</View>
	);
}

function StepName({
	name,
	nameError,
	onName,
}: {
	name: string;
	nameError: string | null;
	onName: (text: string) => void;
}) {
	const muted = useThemeColor("--color-muted-foreground");

	return (
		<View>
			<Text className="text-4xl leading-[40px] font-semibold text-foreground">
				¿Cómo te llamas?
			</Text>
			<Text className="mt-7 text-[13.5px] font-medium text-muted-foreground">Tu nombre</Text>
			<TextInput
				className={`mt-1 border-b-[1.5px] px-0 pt-2 pb-2.5 text-[28px] font-medium text-foreground ${nameError ? "border-warning" : "border-foreground"}`}
				placeholder="Tu nombre"
				placeholderTextColor={muted}
				autoCapitalize="words"
				autoComplete="given-name"
				textContentType="givenName"
				maxLength={NAME_MAX}
				testID="onboarding-name"
				value={name}
				onChangeText={onName}
				accessibilityLabel="Tu nombre"
			/>
			<FieldError>{nameError}</FieldError>
		</View>
	);
}

function StepToday({
	todayText,
	todayError,
	onToday,
}: {
	todayText: string;
	todayError: string | null;
	onToday: (text: string) => void;
}) {
	return (
		<View>
			<Text className="text-[32px] leading-[35px] font-semibold text-foreground">
				¿Cuánto tienes hoy?
			</Text>
			<Text className="mt-7 text-[13.5px] font-medium text-muted-foreground">
				Efectivo y cuentas, juntos
			</Text>
			<View className="mt-0.5">
				<MoneyField
					value={todayText}
					onChange={onToday}
					testID="onboarding-balance"
					label="¿Cuánto tienes hoy?"
					large
					invalid={todayError !== null}
				/>
			</View>
			<FieldError className="mt-2">{todayError}</FieldError>
		</View>
	);
}

function StepCycle({
	frequency,
	onFrequency,
	plan,
	onOpenDay,
	incomeText,
	incomeError,
	onIncome,
}: {
	frequency: Frequency | "";
	onFrequency: (frequency: Frequency) => void;
	plan: ReturnType<typeof getCyclePlan> | null;
	onOpenDay: () => void;
	incomeText: string;
	incomeError: string | null;
	onIncome: (text: string) => void;
}) {
	const background = useThemeColor("--color-background");

	return (
		<View>
			<Text className="text-[32px] leading-[35px] font-semibold text-foreground">
				¿Cada cuánto te pagan?
			</Text>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel="Cada cuánto te pagan"
				className="mt-5 flex-row flex-wrap gap-2"
			>
				{FREQUENCIES.map((value) => {
					const checked = frequency === value;
					return (
						<PressableScale
							key={value}
							scale={0.985}
							accessibilityRole="radio"
							accessibilityState={{ checked }}
							testID={FREQUENCY_TEST_IDS[value]}
							onPress={() => {
								if (checked) return;
								void Haptics.selectionAsync();
								onFrequency(value);
							}}
							className={`min-h-[52px] w-[48.5%] flex-row items-center gap-2 rounded-[14px] ${checked ? "border-2 border-foreground bg-muted px-2.5" : "border border-input px-[11px]"}`}
						>
							<View
								className={`size-5 items-center justify-center rounded-full ${checked ? "bg-foreground" : "border-[1.5px] border-muted-foreground"}`}
							>
								{checked ? <Check size={12} color={background} /> : null}
							</View>
							<Text className="min-w-0 shrink text-sm leading-[17px] font-semibold text-foreground">
								{FREQUENCY_LABELS[value]}
							</Text>
						</PressableScale>
					);
				})}
			</View>

			{plan && plan.frequency !== "variable" ? (
				<>
					<Text className="mt-[18px] text-[13.5px] font-medium text-muted-foreground">
						{getStartDayTitle(plan.cadence)}
					</Text>
					<View className="mt-0.5">
						<DayRow
							label={getStartDayLabel(plan.cadence, plan.cycleStartDay)}
							value="Cambiar"
							accessibilityLabel={`${getStartDayTitle(plan.cadence)} ${getStartDayLabel(plan.cadence, plan.cycleStartDay)}. Cambiar`}
							onPress={onOpenDay}
							testID="onboarding-pay-day"
						/>
					</View>
				</>
			) : null}

			{/* The region stays mounted so a screen reader announces what appears in it. */}
			<View
				accessibilityLiveRegion="polite"
				className={plan ? "mt-3 rounded-2xl bg-muted px-3.5 py-3" : undefined}
			>
				{plan ? (
					<>
						<Text className="text-[15px] leading-[20px] font-semibold text-foreground">
							{describePayday(plan.frequency, plan.cycleStartDay)}
						</Text>
						<Text className="mt-1 text-xs text-muted-foreground">
							Tu primer ciclo{"  "}
							<Text className="font-mono text-sm text-foreground">{plan.firstCycle}</Text>
						</Text>
						{plan.frequency === "variable" ? (
							<Text className="mt-1 text-xs text-muted-foreground">Lo cambias en Ajustes.</Text>
						) : null}
					</>
				) : null}
			</View>

			{plan && plan.frequency !== "variable" ? (
				<>
					<Text className="mt-[18px] text-[13.5px] font-medium text-muted-foreground">
						¿Cuánto te pagan? · opcional
					</Text>
					<MoneyField
						value={incomeText}
						onChange={onIncome}
						label="Cuánto te pagan, opcional"
						testID="onboarding-salary"
						invalid={incomeError !== null}
					/>
					<Text className="mt-1.5 text-xs text-muted-foreground">Si varía, déjalo vacío.</Text>
					<FieldError>{incomeError}</FieldError>
				</>
			) : null}
		</View>
	);
}

function StepSplit({
	split,
	amounts,
	onChange,
	error,
}: {
	split: Split;
	amounts: EnvelopeAmounts;
	onChange: (split: Split) => void;
	error: string | null;
}) {
	return (
		<View>
			<Text className="mb-1 text-4xl leading-[40px] font-semibold text-foreground">
				Así se reparte
			</Text>
			<SplitFields split={split} amounts={amounts} onChange={onChange} />
			<Text className="mt-3 text-[13px] text-muted-foreground">
				Puedes cambiarlo cuando quieras en tus sobres.
			</Text>
			<FieldError className="mt-2">{error}</FieldError>
		</View>
	);
}

export default function OnboardingScreen() {
	const insets = useSafeAreaInsets();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));

	// The form waits for the profile: with a plan, Primeros pasos is closed and the form must not flash.
	if (profile === undefined) {
		return (
			<View className="flex-1 gap-3 bg-background px-6" style={{ paddingTop: insets.top + 12 }}>
				<Skeleton className="h-10 w-56" />
				<Skeleton className="h-14" />
				<Skeleton className="h-14" />
			</View>
		);
	}
	// Primeros pasos can't be reopened once there is a personal plan.
	if (profile?.plan) return <Redirect href="/" />;

	// The form starts its name from the profile, so it mounts only once the profile is here.
	return <OnboardingForm profileName={profile?.name ?? ""} />;
}

function OnboardingForm({ profileName }: { profileName: string }) {
	const insets = useSafeAreaInsets();
	const complete = useMutation({ mutationFn: useConvexMutation(api.profiles.completeOnboarding) });
	const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
	const [name, setName] = useState(profileName);
	const [nameError, setNameError] = useState<string | null>(null);
	const [frequency, setFrequency] = useState<Frequency | "">("");
	const [startDay, setStartDay] = useState("1");
	const [incomeText, setIncomeText] = useState("");
	const [incomeError, setIncomeError] = useState<string | null>(null);
	const [todayText, setTodayText] = useState("");
	const [todayError, setTodayError] = useState<string | null>(null);
	const [split, setSplit] = useState(DEFAULT_SPLIT);
	const [splitError, setSplitError] = useState<string | null>(null);
	const [dayOpen, setDayOpen] = useState(false);
	const saving = complete.isPending;
	const saveError = complete.error
		? readError(complete.error, "No pudimos guardar. Inténtalo otra vez.")
		: null;
	// The day is read on every render: with the app in the background it can change.
	const plan = isFrequency(frequency) ? getCyclePlan(frequency, startDay, getLimaDate()) : null;
	const last = step === 4;
	const waitsForFrequency = step === 2 && plan === null;

	function next() {
		if (step === 1) {
			const parsed = nameStepSchema.safeParse({ name });
			setNameError(parsed.success ? null : parsed.error.issues[0].message);
			if (parsed.success) setStep(2);
		} else if (step === 2) {
			const parsed = cycleStepSchema.safeParse({ frequency, startDay, cycleIncome: incomeText });
			const incomeIssue = parsed.success
				? undefined
				: parsed.error.issues.find((issue) => issue.path[0] === "cycleIncome");
			setIncomeError(incomeIssue?.message ?? null);
			if (parsed.success) setStep(3);
		} else if (step === 3) {
			const parsed = todayStepSchema.safeParse({ todayAmount: todayText });
			setTodayError(parsed.success ? null : parsed.error.issues[0].message);
			if (parsed.success) setStep(4);
		}
	}

	function back() {
		complete.reset();
		setStep((current) => (current === 4 ? 3 : current === 3 ? 2 : 1));
	}

	function finish() {
		if (saving) return;
		const parsed = splitStepSchema.safeParse({ split });
		setSplitError(parsed.success ? null : parsed.error.issues[0].message);
		// The cycle step does not let an unpicked frequency through; `plan` narrows the type.
		if (!parsed.success || !plan) return;
		complete.mutate({
			name,
			cadence: plan.cadence,
			cycleStartDay: plan.cycleStartDay,
			incomeCents: toCents(incomeText) || undefined,
			todayCents: toCents(todayText),
			split,
		});
	}

	const onBack = useEffectEvent(back);

	// Android back goes to the step before; on the first step it keeps its default.
	useEffect(() => {
		if (step === 1) return;
		const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
			onBack();
			return true;
		});
		return () => subscription.remove();
	}, [step]);

	return (
		<KeyboardAvoidingView
			testID="onboarding-screen"
			className="flex-1 bg-background"
			behavior="padding"
		>
			<View style={{ paddingTop: insets.top }}>
				<StepHeader step={step} onBack={back} />
			</View>
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6 pt-4 pb-6"
				keyboardShouldPersistTaps="handled"
			>
				{/* The first step arrives with the screen; only moving between steps animates. */}
				<LayoutAnimationConfig skipEntering>
					<Animated.View key={step} entering={enter}>
						{step === 1 ? (
							<StepName
								name={name}
								nameError={nameError}
								onName={(text) => {
									setName(text);
									setNameError(null);
								}}
							/>
						) : step === 2 ? (
							<StepCycle
								frequency={frequency}
								onFrequency={(picked) => {
									setFrequency(picked);
									setStartDay(DEFAULT_START_DAY[picked]);
									// The income field is hidden without a fixed pay: nothing typed there may block the step.
									if (picked === "variable") {
										setIncomeText("");
										setIncomeError(null);
									}
								}}
								plan={plan}
								onOpenDay={() => setDayOpen(true)}
								incomeText={incomeText}
								incomeError={incomeError}
								onIncome={(text) => {
									setIncomeText(text);
									setIncomeError(null);
								}}
							/>
						) : step === 3 ? (
							<StepToday
								todayText={todayText}
								todayError={todayError}
								onToday={(text) => {
									setTodayText(text);
									setTodayError(null);
								}}
							/>
						) : (
							<StepSplit
								split={split}
								amounts={splitIncome(toCents(todayText), split)}
								onChange={(picked) => {
									setSplit(picked);
									setSplitError(null);
								}}
								error={splitError ?? saveError}
							/>
						)}
					</Animated.View>
				</LayoutAnimationConfig>
			</ScrollView>
			<View className="px-6 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
				<Button
					label={last ? (saving ? "Guardando…" : "Empezar mi ciclo") : "Continuar"}
					disabled={waitsForFrequency || (last && saving)}
					accessibilityHint={waitsForFrequency ? "Elige cada cuánto te pagan" : undefined}
					onPress={last ? finish : next}
					testID={last ? "onboarding-start" : "onboarding-continue"}
				/>
			</View>

			<BottomSheet isPresented={dayOpen} onDismiss={() => setDayOpen(false)}>
				{plan ? (
					<DayList
						cadence={plan.cadence}
						value={plan.cycleStartDay}
						onPick={(day) => {
							setStartDay(String(day));
							setDayOpen(false);
						}}
					/>
				) : null}
			</BottomSheet>
		</KeyboardAvoidingView>
	);
}
