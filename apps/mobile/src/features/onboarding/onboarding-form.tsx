import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { toCents } from "@quipu/backend/shared/budget";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { getCyclePlan, isFrequency, resolveCycle } from "@quipu/backend/shared/start-day";
import { useSelector } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import { BackHandler, ScrollView, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { DayList } from "@/features/cycle/day-list";
import { useAppForm } from "@/hooks/use-app-form";
import { enter } from "@/lib/motion";
import { readError } from "@/lib/read-error";
import { EMPTY_VALUES, type OnboardingStep } from "./onboarding-form-values";
import { StepBody } from "./step-body";
import { StepFooter } from "./step-footer";
import { StepHeader } from "./step-header";

export function OnboardingForm({ profileName }: { profileName: string }) {
	const insets = useSafeAreaInsets();
	const complete = useMutation({ mutationFn: useConvexMutation(api.profiles.completeOnboarding) });
	const [step, setStep] = useState<OnboardingStep>(1);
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
						<StepBody
							form={form}
							step={step}
							plan={plan}
							onOpenDay={() => setDayOpen(true)}
							saveError={saveError}
						/>
					</Animated.View>
				</LayoutAnimationConfig>
			</ScrollView>
			<View className="px-6 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
				<StepFooter
					form={form}
					step={step}
					onNext={setStep}
					waitsForFrequency={step === 2 && plan === null}
					saving={complete.isPending}
				/>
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
