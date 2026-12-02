import {
	cycleStepSchema,
	nameStepSchema,
	splitStepSchema,
	todayStepSchema,
} from "@quipu/backend/shared/onboarding-schemas";
import { Button } from "@/components/ui/button";
import { withForm } from "@/hooks/use-app-form";
import { EMPTY_VALUES, type OnboardingStep, validationLogic } from "./onboarding-form-values";

/** The step's button. Its group wraps only it: the errors land on the form's fields, wherever they render. */
export const StepFooter = withForm({
	defaultValues: EMPTY_VALUES,
	props: {
		step: 1 as OnboardingStep,
		onNext: (_next: OnboardingStep) => {},
		waitsForFrequency: false,
		saving: false,
	},
	render: function Render({ form, step, onNext, waitsForFrequency, saving }) {
		const continueButton = (onPress: () => void) => (
			<Button
				label="Continuar"
				disabled={waitsForFrequency}
				accessibilityHint={waitsForFrequency ? "Elige cada cuánto te pagan" : undefined}
				onPress={onPress}
				testID="onboarding-continue"
			/>
		);

		if (step === 1) {
			return (
				<form.FormGroup
					name="nameStep"
					validationLogic={validationLogic}
					validators={{ onDynamic: nameStepSchema }}
					onGroupSubmit={() => onNext(2)}
				>
					{(group) => continueButton(() => void group.handleSubmit())}
				</form.FormGroup>
			);
		}
		if (step === 2) {
			return (
				<form.FormGroup
					name="cycleStep"
					validationLogic={validationLogic}
					validators={{ onDynamic: cycleStepSchema }}
					onGroupSubmit={() => onNext(3)}
				>
					{(group) => continueButton(() => void group.handleSubmit())}
				</form.FormGroup>
			);
		}
		if (step === 3) {
			return (
				<form.FormGroup
					name="todayStep"
					validationLogic={validationLogic}
					validators={{ onDynamic: todayStepSchema }}
					onGroupSubmit={() => onNext(4)}
				>
					{(group) => continueButton(() => void group.handleSubmit())}
				</form.FormGroup>
			);
		}
		// form.handleSubmit doesn't run group validators: the group passes first.
		return (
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
		);
	},
});
