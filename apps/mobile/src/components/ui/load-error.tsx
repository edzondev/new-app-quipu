import { Text, View } from "react-native";
import ArrowRotate from "reicon-react-native/icons/ArrowRotate";
import { Button } from "@/components/ui/button";
import { useThemeColor } from "@/lib/use-theme-color";

/** O3: what did not load, that nothing was lost, and «Reintentar». */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
	const iconColor = useThemeColor("--color-primary-foreground");

	return (
		<View testID="load-error" accessibilityRole="alert" className="pt-16">
			<Text className="text-[30px] leading-[34.5px] font-semibold text-foreground">{message}</Text>
			<Text className="mt-2.5 text-sm leading-[21px] text-muted-foreground">
				Tus datos están a salvo. Prueba otra vez.
			</Text>
			<View className="mt-6 self-start">
				<Button
					label="Reintentar"
					icon={<ArrowRotate size={18} color={iconColor} />}
					testID="load-error-retry"
					onPress={onRetry}
				/>
			</View>
		</View>
	);
}
