import { TOO_MANY_DECIMALS } from "@quipu/backend/shared/budget";
import { Text, TextInput, View } from "react-native";
import { useThemeColor } from "@/lib/use-theme-color";

/** The big amount under the form's title; with more than two decimals it turns warning and says why. */
export function AmountInput({
	value,
	onChange,
	tooManyDecimals,
}: {
	value: string;
	onChange: (value: string) => void;
	tooManyDecimals: boolean;
}) {
	const muted = useThemeColor("--color-muted-foreground");

	return (
		<>
			<View
				className={`mt-5 flex-row items-baseline gap-2 border-b pb-2 ${tooManyDecimals ? "border-warning" : "border-input"}`}
			>
				<Text className="font-mono text-[22px] text-muted-foreground">S/</Text>
				<TextInput
					className="min-w-0 flex-1 font-mono text-[46px] leading-none text-foreground"
					keyboardType="decimal-pad"
					autoFocus={!value}
					value={value}
					onChangeText={onChange}
					placeholder="0.00"
					placeholderTextColor={muted}
					accessibilityLabel="Monto"
					testID="register-amount"
				/>
			</View>
			{tooManyDecimals ? (
				<Text
					accessibilityRole="alert"
					testID="register-error"
					className="mt-1.5 text-[13px] text-warning-foreground"
				>
					{TOO_MANY_DECIMALS}
				</Text>
			) : null}
		</>
	);
}
