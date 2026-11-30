import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { splitIncome, toCents } from "@quipu/backend/shared/budget";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { NAME_MAX } from "@quipu/backend/shared/name";
import {
	cycleStepSchema,
	nameStepSchema,
	type OnboardingValues,
	splitStepSchema,
	todayStepSchema,
} from "@quipu/backend/shared/onboarding-schemas";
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
	resolveCycle,
} from "@quipu/backend/shared/start-day";
import { revalidateLogic, useSelector } from "@tanstack/react-form";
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
import { useAppForm, withForm } from "@/hooks/use-app-form";
import { enter } from "@/lib/motion";
import { readError } from "@/lib/read-error";
import { useThemeColor } from "@/lib/use-theme-color";

const STEPS = [1, 2, 3, 4] as const;

const EMPTY_VALUES: OnboardingValues = {
	nameStep: { name: "" },
	cycleStep: { frequency: "", startDay: "1", cycleIncome: "" },
	todayStep: { todayAmount: "" },
	splitStep: { split: { needs: 50, wants: 30, savings: 20 } },
};

// Each step's group checks its schema on «Continuar», and again as it changes after that, like the web.
const validationLogic = revalidateLogic();

const FREQUENCY_TEST_IDS: Record<Frequency, string> = {
	monthly: "onboarding-pay-monthly",
	biweekly: "onboarding-pay-biweekly",
	weekly: "onboarding-pay-weekly",
	variable: "onboarding-pay-none",
};

type CyclePlan = ReturnType<typeof getCyclePlan>;

// TanStack Form 1.33.5 types a field's errors from form and field validators only: a group's issues
// come out untyped. Like the web's firstErrorMessage; remove it once the library types them.
function firstError(errors: readonly unknown[]): string | null {
	const first = errors[0];
	if (typeof first !== "object" || first === null || !("message" in first)) return null;
	return typeof first.message === "string" ? first.message : null;
}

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

const StepName = withForm({
	defaultValues: EMPTY_VALUES,
	render: function Render({ form }) {
		const muted = useThemeColor("--color-muted-foreground");

		return (
			<View>
				<Text className="text-4xl leading-[40px] font-semibold text-foreground">
					¿Cómo te llamas?
				</Text>
				<Text className="mt-7 text-[13.5px] font-medium text-muted-foreground">Tu nombre</Text>
				<form.Field name="nameStep.name">
					{(field) => {
						const error = firstError(field.state.meta.errors);
						return (
							<>
								<TextInput
									className={`mt-1 border-b-[1.5px] px-0 pt-2 pb-2.5 text-[28px] font-medium text-foreground ${error ? "border-warning" : "border-foreground"}`}
									placeholder="Tu nombre"
									placeholderTextColor={muted}
									autoCapitalize="words"
									autoComplete="given-name"
									textContentType="givenName"
									maxLength={NAME_MAX}
									testID="onboarding-name"
									value={field.state.value}
									onChangeText={field.handleChange}
									accessibilityLabel="Tu nombre"
								/>
								<FieldError>{error}</FieldError>
							</>
						);
					}}
				</form.Field>
			</View>
		);
	},
});

const StepToday = withForm({
	defaultValues: EMPTY_VALUES,
	render: ({ form }) => (
		<View>
			<Text className="text-[32px] leading-[35px] font-semibold text-foreground">
				¿Cuánto tienes hoy?
			</Text>
			<Text className="mt-7 text-[13.5px] font-medium text-muted-foreground">
				Efectivo y cuentas, juntos
			</Text>
			<form.Field name="todayStep.todayAmount">
				{(field) => {
					const error = firstError(field.state.meta.errors);
					return (
						<>
							<View className="mt-0.5">
								<MoneyField
									value={field.state.value}
									onChange={field.handleChange}
									testID="onboarding-balance"
									label="¿Cuánto tienes hoy?"
									large
									invalid={error !== null}
								/>
							</View>
							<FieldError className="mt-2">{error}</FieldError>
						</>
					);
				}}
			</form.Field>
		</View>
	),
});

const StepCycle = withForm({
	defaultValues: EMPTY_VALUES,
	props: { plan: null as CyclePlan | null, onOpenDay: () => {} },
	render: function Render({ form, plan, onOpenDay }) {
		const background = useThemeColor("--color-background");

		return (
			<View>
				<Text className="text-[32px] leading-[35px] font-semibold text-foreground">
					¿Cada cuánto te pagan?
				</Text>
				<form.Field name="cycleStep.frequency">
					{(field) => (
						<View
							accessibilityRole="radiogroup"
							accessibilityLabel="Cada cuánto te pagan"
							className="mt-5 flex-row flex-wrap gap-2"
						>
							{FREQUENCIES.map((value) => {
								const checked = field.state.value === value;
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
											field.handleChange(value);
											form.setFieldValue("cycleStep.startDay", DEFAULT_START_DAY[value]);
											// The income field is hidden without a fixed pay: nothing typed there may block the step.
											if (value === "variable") form.setFieldValue("cycleStep.cycleIncome", "");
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
					)}
				</form.Field>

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
					<form.Field name="cycleStep.cycleIncome">
						{(field) => {
							const error = firstError(field.state.meta.errors);
							return (
								<>
									<Text className="mt-[18px] text-[13.5px] font-medium text-muted-foreground">
										¿Cuánto te pagan? · opcional
									</Text>
									<MoneyField
										value={field.state.value}
										onChange={field.handleChange}
										label="Cuánto te pagan, opcional"
										testID="onboarding-salary"
										invalid={error !== null}
									/>
									<Text className="mt-1.5 text-xs text-muted-foreground">
										Si varía, déjalo vacío.
									</Text>
									<FieldError>{error}</FieldError>
								</>
							);
						}}
					</form.Field>
				) : null}
			</View>
		);
	},
});

const StepSplit = withForm({
	defaultValues: EMPTY_VALUES,
	props: { saveError: null as string | null },
	render: function Render({ form, saveError }) {
		const todayAmount = useSelector(form.store, (state) => state.values.todayStep.todayAmount);

		return (
			<View>
				<Text className="mb-1 text-4xl leading-[40px] font-semibold text-foreground">
					Así se reparte
				</Text>
				<form.Field name="splitStep.split">
					{(field) => (
						<>
							<SplitFields
								split={field.state.value}
								amounts={splitIncome(toCents(todayAmount), field.state.value)}
								onChange={field.handleChange}
							/>
							<Text className="mt-3 text-[13px] text-muted-foreground">
								Puedes cambiarlo cuando quieras en tus sobres.
							</Text>
							<FieldError className="mt-2">
								{firstError(field.state.meta.errors) ?? saveError}
							</FieldError>
						</>
					)}
				</form.Field>
			</View>
		);
	},
});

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
	const [dayOpen, setDayOpen] = useState(false);
	const form = useAppForm({
		defaultValues: { ...EMPTY_VALUES, nameStep: { name: profileName } },
		onSubmit: ({ value: { nameStep, cycleStep, todayStep, splitStep } }) => {
			// The cycle group does not let an unpicked frequency through; this narrows the type.
			if (complete.isPending || !isFrequency(cycleStep.frequency)) return;
			complete.mutate({
				name: nameStep.name,
				...resolveCycle(cycleStep.frequency, cycleStep.startDay),
				// Left empty, the usual income is omitted from the plan instead of saved as 0.
				incomeCents: toCents(cycleStep.cycleIncome) || undefined,
				todayCents: toCents(todayStep.todayAmount),
				split: splitStep.split,
			});
		},
	});
	const frequency = useSelector(form.store, (state) => state.values.cycleStep.frequency);
	const startDay = useSelector(form.store, (state) => state.values.cycleStep.startDay);
	// The day is read on every render: with the app in the background it can change.
	const plan = isFrequency(frequency) ? getCyclePlan(frequency, startDay, getLimaDate()) : null;
	const waitsForFrequency = step === 2 && plan === null;
	const saving = complete.isPending;
	const saveError = complete.error
		? readError(complete.error, "No pudimos guardar. Inténtalo otra vez.")
		: null;

	function back() {
		complete.reset();
		setStep((current) => (current === 4 ? 3 : current === 3 ? 2 : 1));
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

	const continueButton = (onPress: () => void) => (
		<Button
			label="Continuar"
			disabled={waitsForFrequency}
			accessibilityHint={waitsForFrequency ? "Elige cada cuánto te pagan" : undefined}
			onPress={onPress}
			testID="onboarding-continue"
		/>
	);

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
							<StepName form={form} />
						) : step === 2 ? (
							<StepCycle form={form} plan={plan} onOpenDay={() => setDayOpen(true)} />
						) : step === 3 ? (
							<StepToday form={form} />
						) : (
							<StepSplit form={form} saveError={saveError} />
						)}
					</Animated.View>
				</LayoutAnimationConfig>
			</ScrollView>
			{/* The group wraps only the button: its errors land on the form's fields, wherever they render. */}
			<View className="px-6 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
				{step === 1 ? (
					<form.FormGroup
						name="nameStep"
						validationLogic={validationLogic}
						validators={{ onDynamic: nameStepSchema }}
						onGroupSubmit={() => setStep(2)}
					>
						{(group) => continueButton(() => void group.handleSubmit())}
					</form.FormGroup>
				) : step === 2 ? (
					<form.FormGroup
						name="cycleStep"
						validationLogic={validationLogic}
						validators={{ onDynamic: cycleStepSchema }}
						onGroupSubmit={() => setStep(3)}
					>
						{(group) => continueButton(() => void group.handleSubmit())}
					</form.FormGroup>
				) : step === 3 ? (
					<form.FormGroup
						name="todayStep"
						validationLogic={validationLogic}
						validators={{ onDynamic: todayStepSchema }}
						onGroupSubmit={() => setStep(4)}
					>
						{(group) => continueButton(() => void group.handleSubmit())}
					</form.FormGroup>
				) : (
					// form.handleSubmit doesn't run group validators: the group passes first.
					<form.FormGroup
						name="splitStep"
						validationLogic={validationLogic}
						validators={{ onDynamic: splitStepSchema }}
						onGroupSubmit={() => form.handleSubmit()}
					>
						{(group) => (
							<Button
								label={saving ? "Guardando…" : "Empezar mi ciclo"}
								disabled={saving}
								onPress={() => void group.handleSubmit()}
								testID="onboarding-start"
							/>
						)}
					</form.FormGroup>
				)}
			</View>

			<BottomSheet isPresented={dayOpen} onDismiss={() => setDayOpen(false)}>
				{plan ? (
					<DayList
						cadence={plan.cadence}
						value={plan.cycleStartDay}
						onPick={(day) => {
							form.setFieldValue("cycleStep.startDay", String(day));
							setDayOpen(false);
						}}
					/>
				) : null}
			</BottomSheet>
		</KeyboardAvoidingView>
	);
}
