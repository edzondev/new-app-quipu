import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { formatClock } from "./validation";

export function ResendRow({
	canResend,
	secondsLeft,
	resending,
	onResend,
}: {
	canResend: boolean;
	secondsLeft: number;
	resending: boolean;
	onResend: () => void;
}) {
	return (
		<View className="flex-row flex-wrap items-center justify-between gap-x-6">
			{canResend ? (
				<Pressable
					accessibilityRole="button"
					accessibilityState={{ disabled: resending }}
					testID="verify-resend"
					disabled={resending}
					onPress={onResend}
					className={`min-h-11 justify-center ${resending ? "opacity-50" : ""} active:opacity-60`}
				>
					<Text className="text-[13px] font-semibold text-foreground underline">
						Reenviar código
					</Text>
				</Pressable>
			) : (
				<Text
					testID="verify-resend-clock"
					className="min-h-11 py-3 font-mono text-[13px] text-muted-foreground"
				>
					Reenviar en {formatClock(secondsLeft)}
				</Text>
			)}
			<Pressable
				accessibilityRole="button"
				testID="verify-change-email"
				onPress={() => router.back()}
				className="min-h-11 justify-center active:opacity-60"
			>
				<Text className="text-[13px] font-semibold text-foreground underline">Cambiar</Text>
			</Pressable>
		</View>
	);
}
