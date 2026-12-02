import { splitIncome, toCents } from "@quipu/backend/shared/budget";
import { useSelector } from "@tanstack/react-form";
import { Text, View } from "react-native";
import { FieldError } from "@/components/ui/field";
import { SplitFields } from "@/features/cycle/split-fields";
import { withForm } from "@/hooks/use-app-form";
import { EMPTY_VALUES, firstError } from "./onboarding-form-values";

export const StepSplit = withForm({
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
