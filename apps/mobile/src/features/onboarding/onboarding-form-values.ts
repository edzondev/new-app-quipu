import type { OnboardingValues } from "@quipu/backend/shared/onboarding-schemas";
import { revalidateLogic } from "@tanstack/react-form";

export type OnboardingStep = 1 | 2 | 3 | 4;

export const EMPTY_VALUES: OnboardingValues = {
	nameStep: { name: "" },
	cycleStep: { frequency: "", startDay: "1", cycleIncome: "" },
	todayStep: { todayAmount: "" },
	splitStep: { split: { needs: 50, wants: 30, savings: 20 } },
};

// Each step's group checks its schema on «Continuar», and again as it changes after that, like the web.
export const validationLogic = revalidateLogic();

// TanStack Form 1.33.5 types a field's errors from form and field validators only: a group's issues
// come out untyped. Like the web's firstErrorMessage; remove it once the library types them.
export function firstError(errors: readonly unknown[]): string | null {
	const first = errors[0];
	if (typeof first !== "object" || first === null || !("message" in first)) return null;
	return typeof first.message === "string" ? first.message : null;
}
