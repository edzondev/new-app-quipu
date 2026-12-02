import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AngleLeft from "reicon-react-native/icons/AngleLeft";
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { enter, exit } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";
import { CodeBoxes } from "./code-boxes";
import { ResendRow } from "./resend-row";
import { useVerifyCode } from "./use-verify-code";

export function VerifyCodeScreen() {
	const { email } = useLocalSearchParams<{ email: string }>();
	if (!email) return <Redirect href="/sign-in" />;
	return <VerifyCodeForm email={email} />;
}

function VerifyCodeForm({ email }: { email: string }) {
	const insets = useSafeAreaInsets();
	const foreground = useThemeColor("--color-foreground");
	const verify = useVerifyCode(email);

	return (
		<KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
			<ScrollView
				contentContainerClassName="px-6"
				contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 12 }}
				keyboardShouldPersistTaps="handled"
			>
				<View className="h-11 justify-center">
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Volver"
						onPress={() => router.back()}
						className="size-11 justify-center active:opacity-60"
					>
						<AngleLeft size={22} color={foreground} />
					</Pressable>
				</View>

				<Text className="mt-6 text-4xl leading-10 font-semibold text-foreground">
					Revisa tu correo
				</Text>
				<Text className="mt-3 text-sm text-muted-foreground">
					Te mandamos un código de 6 dígitos a{" "}
					<Text className="font-semibold text-foreground">{email}</Text>.
				</Text>

				<CodeBoxes code={verify.code} wrong={verify.wrong} onChange={verify.changeCode} />

				{verify.message ? (
					<Animated.Text
						entering={enter}
						exiting={exit}
						accessibilityRole="alert"
						testID="verify-error"
						className="mt-3 text-[13px] text-warning-foreground"
					>
						{verify.message}
					</Animated.Text>
				) : null}

				<Text className="mt-4 text-[13px] text-muted-foreground">Vence en 5 minutos.</Text>

				<ResendRow
					canResend={verify.wrong || verify.secondsLeft === 0}
					secondsLeft={verify.secondsLeft}
					resending={verify.resending}
					onResend={() => void verify.resendCode()}
				/>
			</ScrollView>
			{verify.toastView}
		</KeyboardAvoidingView>
	);
}
