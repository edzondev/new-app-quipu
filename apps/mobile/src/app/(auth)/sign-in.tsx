import { getAuthErrorMessage } from "@quipu/backend/shared/auth-errors";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QuipuLogo } from "@/components/quipu-logo";
import { Button } from "@/components/ui/button";
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { emailError } from "@/features/auth/validation";
import { PRIVACY_URL, TERMS_URL } from "@/features/settings/links";
import { sendSignInCode } from "@/lib/auth-client";
import { enter, exit } from "@/lib/motion";
import { useThemeColor } from "@/lib/use-theme-color";

export default function SignInScreen() {
	const insets = useSafeAreaInsets();
	const { height } = useWindowDimensions();
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [sending, setSending] = useState(false);
	const muted = useThemeColor("--color-muted-foreground");
	async function submit() {
		if (sending) return;
		const problem = emailError(email);
		setError(problem);
		if (problem !== null) return;
		setSending(true);
		try {
			const { error: sendError } = await sendSignInCode(email.trim());
			if (sendError) setError(getAuthErrorMessage(sendError));
			else
				router.push({
					pathname: "/verify-code",
					params: { email: email.trim() },
				});
		} catch {
			setError(getAuthErrorMessage(null));
		} finally {
			setSending(false);
		}
	}

	return (
		<KeyboardAvoidingView
			testID="signin-screen"
			className="flex-1 bg-background"
			behavior="padding"
		>
			<ScrollView
				contentContainerClassName="px-6"
				contentContainerStyle={{
					minHeight: height,
					paddingTop: insets.top + 24,
					paddingBottom: insets.bottom,
				}}
				keyboardShouldPersistTaps="handled"
			>
				<View className="flex-row items-center gap-2">
					<QuipuLogo size={30} />
					<Text className="text-2xl font-semibold text-foreground">Quipu</Text>
				</View>

				<View className="flex-1 justify-center pb-4">
					<Text className="text-[40px] leading-[43px] font-semibold text-foreground">
						Entrar a Quipu
					</Text>

					<Text className="mt-[30px] text-[13.5px] font-medium text-muted-foreground">Correo</Text>
					<TextInput
						className={`min-h-12 border-b pt-2.5 pb-3 text-lg font-medium text-foreground ${error ? "border-warning" : "border-input"}`}
						placeholder="tu@correo.com"
						placeholderTextColor={muted}
						keyboardType="email-address"
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="email"
						textContentType="emailAddress"
						returnKeyType="send"
						value={email}
						onChangeText={(text) => {
							setEmail(text);
							setError(null);
						}}
						onSubmitEditing={() => void submit()}
						accessibilityLabel="Correo"
						testID="signin-email-input"
					/>
					{error ? (
						<Animated.Text
							entering={enter}
							exiting={exit}
							accessibilityRole="alert"
							testID="signin-error"
							className="mt-1.5 text-xs text-warning-foreground"
						>
							{error}
						</Animated.Text>
					) : null}

					<View className="mt-[22px]">
						<Button
							label="Enviar código"
							loading={sending}
							testID="signin-send-code"
							onPress={() => void submit()}
						/>
					</View>
				</View>

				<View className="flex-row justify-center gap-7 pb-1.5">
					<Pressable
						accessibilityRole="link"
						className="min-h-11 justify-center active:opacity-60"
						onPress={() => void Linking.openURL(TERMS_URL)}
					>
						<Text className="text-xs text-muted-foreground">Términos</Text>
					</Pressable>
					<Pressable
						accessibilityRole="link"
						className="min-h-11 justify-center active:opacity-60"
						onPress={() => void Linking.openURL(PRIVACY_URL)}
					>
						<Text className="text-xs text-muted-foreground">Privacidad</Text>
					</Pressable>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
