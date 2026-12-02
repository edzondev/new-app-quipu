import type { getCyclePlan } from "@quipu/backend/shared/start-day";
import { withForm } from "@/hooks/use-app-form";
import { EMPTY_VALUES, type OnboardingStep } from "./onboarding-form-values";
import { StepCycle } from "./step-cycle";
import { StepName } from "./step-name";
import { StepSplit } from "./step-split";
import { StepToday } from "./step-today";

/** The fields of the step that shows now. */
export const StepBody = withForm({
	defaultValues: EMPTY_VALUES,
	props: {
		step: 1 as OnboardingStep,
		plan: null as ReturnType<typeof getCyclePlan> | null,
		onOpenDay: () => {},
		saveError: null as string | null,
	},
	render: function Render({ form, step, plan, onOpenDay, saveError }) {
		if (step === 1) return <StepName form={form} />;
		if (step === 2) return <StepCycle form={form} plan={plan} onOpenDay={onOpenDay} />;
		if (step === 3) return <StepToday form={form} />;
		return <StepSplit form={form} saveError={saveError} />;
	},
});
