import { NAME_MAX } from "@quipu/backend/shared/name";
import { Text, TextInput, View } from "react-native";
import { FieldError } from "@/components/ui/field";
import { withForm } from "@/hooks/use-app-form";
import { useThemeColor } from "@/lib/use-theme-color";
import { EMPTY_VALUES, firstError } from "./onboarding-form-values";

export const StepName = withForm({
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
