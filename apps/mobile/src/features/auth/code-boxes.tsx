import { Text, TextInput, View } from "react-native";
import { CODE_LENGTH } from "./validation";

const BOXES = Array.from({ length: CODE_LENGTH }, (_, index) => index);

/** The code's boxes; an invisible input on top takes the typing. */
export function CodeBoxes({
	code,
	wrong,
	onChange,
}: {
	code: string;
	wrong: boolean;
	onChange: (text: string) => void;
}) {
	function boxClass(index: number) {
		if (wrong) return "border-b-2 border-warning";
		return index === code.length ? "border-b-2 border-foreground" : "border-b border-input";
	}

	return (
		<View className="mt-8">
			<View className="flex-row gap-2.5">
				{BOXES.map((index) => (
					<View
						key={index}
						className={`h-[60px] flex-1 items-center justify-center ${boxClass(index)}`}
					>
						<Text maxFontSizeMultiplier={1.4} className="font-mono text-[28px] text-foreground">
							{code[index] ?? ""}
						</Text>
					</View>
				))}
			</View>
			<TextInput
				className="absolute inset-0 opacity-0"
				autoFocus
				keyboardType="number-pad"
				autoComplete="one-time-code"
				textContentType="oneTimeCode"
				value={code}
				onChangeText={onChange}
				accessibilityLabel="Código de 6 dígitos"
				testID="verify-code-input"
			/>
		</View>
	);
}
