import { useStore } from "@tanstack/react-form";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { authClient, sendSignInCode } from "@/lib/auth-client";
import { showFieldError, useAppForm, useOneAtATime } from "@/lib/form";
import { KeyboardAvoidingView } from "@/lib/ui";
import { emailSchema, formatCountdown, getAuthErrorMessage, otpSchema } from "./sign-in-rules";

export { SettingsScreen } from "./settings-screen";

const RESEND_WAIT_MS = 90_000;
const CODE_SLOTS = [0, 1, 2, 3, 4, 5];

/** The error message for asking a code, or null when it was sent. */
async function requestCode(email: string) {
	try {
		const { error } = await sendSignInCode(email);
		return error ? getAuthErrorMessage(error) : null;
	} catch {
		// The call rejected instead of answering (no network).
		return getAuthErrorMessage(null);
	}
}

export function SignInScreen() {
	const [step, setStep] = useState<"email" | "code">("email");
	const form = useAppForm({
		defaultValues: { email: "" },
		onSubmit: async ({ value, formApi }) => {
			const error = await requestCode(value.email.trim());
			if (error) showFieldError(formApi, "email", error);
			else setStep("code");
		},
	});
	const submit = useOneAtATime(form.handleSubmit);
	const email = useStore(form.store, (state) => state.values.email.trim());
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

	if (step === "code") {
		return <CodeStep email={email} onChangeEmail={() => setStep("email")} />;
	}

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-5 text-3xl text-foreground">Entrar</Text>
					<form.AppField name="email" validators={{ onSubmit: emailSchema }}>
						{(field) => (
							<field.TextField
								label="Correo"
								placeholder="tu@correo.com"
								keyboardType="email-address"
								autoCapitalize="none"
								autoCorrect={false}
								autoComplete="email"
								textContentType="emailAddress"
								returnKeyType="send"
								onSubmitEditing={submit}
								autoFocus
							/>
						)}
					</form.AppField>
				</View>
				<View className="px-6 pb-6">
					<Pressable
						className="h-14 items-center justify-center rounded-full bg-primary disabled:opacity-60"
						disabled={isSubmitting}
						onPress={submit}
					>
						<Text className="text-base font-medium text-primary-foreground">Enviar código</Text>
					</Pressable>
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}

type CodeStepProps = {
	email: string;
	onChangeEmail: () => void;
};

function CodeStep({ email, onChangeEmail }: CodeStepProps) {
	// The code was sent right before this step appeared.
	const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_WAIT_MS);
	const [now, setNow] = useState(() => Date.now());
	const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
	const isWaiting = secondsLeft > 0;

	useEffect(() => {
		if (!isWaiting) return;
		const id = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(id);
	}, [isWaiting]);

	const form = useAppForm({
		defaultValues: { code: "" },
		onSubmit: async ({ value, formApi }) => {
			try {
				// On success the session changes and the root layout leaves this screen.
				const { error } = await authClient.signIn.emailOtp({ email, otp: value.code });
				if (error) showFieldError(formApi, "code", getAuthErrorMessage(error));
			} catch {
				showFieldError(formApi, "code", getAuthErrorMessage(null));
			}
		},
	});
	const verify = useOneAtATime(form.handleSubmit);
	const resend = useOneAtATime(async () => {
		const error = await requestCode(email);
		if (error) {
			showFieldError(form, "code", error);
			return;
		}
		form.reset();
		const start = Date.now();
		setResendAt(start + RESEND_WAIT_MS);
		setNow(start);
	});
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-2 text-3xl text-foreground">Revisa tu correo</Text>
					<Text className="text-base text-muted-foreground">{email}</Text>
					<Pressable
						className="h-11 justify-center self-start"
						disabled={isSubmitting}
						onPress={onChangeEmail}
					>
						<Text className="text-sm font-medium text-foreground underline">Cambiar correo</Text>
					</Pressable>
					<form.AppField name="code" validators={{ onSubmit: otpSchema }}>
						{(field) => (
							<View className="mt-3">
								<View className="flex-row gap-2">
									{CODE_SLOTS.map((slot) => (
										<View
											key={slot}
											className={
												slot === field.state.value.length
													? "h-14 flex-1 items-center justify-center rounded-xl border-[1.5px] border-foreground bg-muted"
													: "h-14 flex-1 items-center justify-center rounded-xl border-[1.5px] border-transparent bg-muted"
											}
										>
											<Text className="text-2xl text-foreground">
												{field.state.value[slot] ?? ""}
											</Text>
										</View>
									))}
									<TextInput
										className="absolute inset-0 opacity-0"
										accessibilityLabel="Código de 6 dígitos"
										value={field.state.value}
										onChangeText={(text) => field.handleChange(text.replace(/\D/g, "").slice(0, 6))}
										editable={!isSubmitting}
										keyboardType="number-pad"
										autoComplete="one-time-code"
										textContentType="oneTimeCode"
										maxLength={6}
										onSubmitEditing={verify}
										autoFocus
									/>
								</View>
								<field.FieldError />
							</View>
						)}
					</form.AppField>
					<Text className="mt-3 text-sm text-muted-foreground">Vence en 5 minutos.</Text>
					<Pressable
						className="h-11 justify-center self-start"
						disabled={isWaiting || isSubmitting}
						onPress={resend}
					>
						<Text
							className={
								isWaiting
									? "text-sm font-medium text-muted-foreground"
									: "text-sm font-medium text-foreground"
							}
						>
							{isWaiting ? `Reenviar en ${formatCountdown(secondsLeft)}` : "Reenviar código"}
						</Text>
					</Pressable>
				</View>
				<View className="px-6 pb-6">
					<Pressable
						className="h-14 items-center justify-center rounded-full bg-primary disabled:opacity-60"
						disabled={isSubmitting}
						onPress={verify}
					>
						<Text className="text-base font-medium text-primary-foreground">Entrar</Text>
					</Pressable>
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}
