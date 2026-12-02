import { Text, View } from "react-native";
import { FieldError } from "@/components/ui/field";
import { MoneyField } from "@/components/ui/money-field";
import { withForm } from "@/hooks/use-app-form";
import { EMPTY_VALUES, firstError } from "./onboarding-form-values";

export const StepToday = withForm({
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
