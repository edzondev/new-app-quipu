import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from "react-native";
import { authClient, sendSignInCode } from "@/lib/auth-client";
import { emailSchema, formatCountdown, getAuthErrorMessage, otpSchema } from "./sign-in-rules";

const RESEND_WAIT_MS = 90_000;
const CODE_SLOTS = [0, 1, 2, 3, 4, 5];

export function SignInScreen() {
	const [email, setEmail] = useState("");
	const [step, setStep] = useState<"email" | "code">("email");
	const [error, setError] = useState("");
	const [isSending, setIsSending] = useState(false);

	async function sendCode() {
		const parsed = emailSchema.safeParse(email);
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "");
			return;
		}
		setError("");
		setIsSending(true);
		try {
			const { error } = await sendSignInCode(parsed.data);
			if (error) {
				setError(getAuthErrorMessage(error));
				return;
			}
			setEmail(parsed.data);
			setStep("code");
		} catch {
			// The call rejected instead of answering (no network).
			setError(getAuthErrorMessage(null));
		} finally {
			setIsSending(false);
		}
	}

	if (step === "code") {
		return <CodeStep email={email} onChangeEmail={() => setStep("email")} />;
	}

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-5 text-3xl text-foreground">Entrar</Text>
					<Text className="mb-2 ml-1 text-sm font-medium text-foreground">Correo</Text>
					<TextInput
						className="h-14 rounded-2xl bg-muted px-4.5 text-base text-foreground"
						placeholderTextColorClassName="accent-muted-foreground"
						cursorColorClassName="accent-primary"
						placeholder="tu@correo.com"
						value={email}
						onChangeText={setEmail}
						keyboardType="email-address"
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="email"
						textContentType="emailAddress"
						returnKeyType="send"
						onSubmitEditing={sendCode}
						autoFocus
					/>
					{error ? <Text className="mt-3 text-sm text-warning-foreground">{error}</Text> : null}
				</View>
				<View className="px-6 pb-6">
					<Pressable
						className="h-14 items-center justify-center rounded-full bg-primary disabled:opacity-60"
						disabled={isSending}
						onPress={sendCode}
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
	const [code, setCode] = useState("");
	const [error, setError] = useState("");
	const [isBusy, setIsBusy] = useState(false);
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

	async function verify() {
		const parsed = otpSchema.safeParse(code);
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "");
			return;
		}
		setError("");
		setIsBusy(true);
		try {
			// On success the session changes and the root layout leaves this screen.
			const { error } = await authClient.signIn.emailOtp({ email, otp: code });
			if (error) setError(getAuthErrorMessage(error));
		} catch {
			setError(getAuthErrorMessage(null));
		} finally {
			setIsBusy(false);
		}
	}

	async function resend() {
		setError("");
		setIsBusy(true);
		try {
			const { error } = await sendSignInCode(email);
			if (error) {
				setError(getAuthErrorMessage(error));
				return;
			}
			setCode("");
			const start = Date.now();
			setResendAt(start + RESEND_WAIT_MS);
			setNow(start);
		} catch {
			setError(getAuthErrorMessage(null));
		} finally {
			setIsBusy(false);
		}
	}

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-2 text-3xl text-foreground">Revisa tu correo</Text>
					<Text className="text-base text-muted-foreground">{email}</Text>
					<Pressable
						className="h-11 justify-center self-start"
						disabled={isBusy}
						onPress={onChangeEmail}
					>
						<Text className="text-sm font-medium text-foreground underline">Cambiar correo</Text>
					</Pressable>
					<View className="mt-3 flex-row gap-2">
						{CODE_SLOTS.map((slot) => (
							<View
								key={slot}
								className={
									slot === code.length
										? "h-14 flex-1 items-center justify-center rounded-xl border-[1.5px] border-foreground bg-muted"
										: "h-14 flex-1 items-center justify-center rounded-xl border-[1.5px] border-transparent bg-muted"
								}
							>
								<Text className="text-2xl text-foreground">{code[slot] ?? ""}</Text>
							</View>
						))}
						<TextInput
							className="absolute inset-0 opacity-0"
							accessibilityLabel="Código de 6 dígitos"
							value={code}
							onChangeText={(text) => setCode(text.replace(/\D/g, "").slice(0, 6))}
							keyboardType="number-pad"
							autoComplete="one-time-code"
							textContentType="oneTimeCode"
							maxLength={6}
							onSubmitEditing={verify}
							autoFocus
						/>
					</View>
					{error ? <Text className="mt-3 text-sm text-warning-foreground">{error}</Text> : null}
					<Text className="mt-3 text-sm text-muted-foreground">Vence en 5 minutos.</Text>
					<Pressable
						className="h-11 justify-center self-start"
						disabled={isWaiting || isBusy}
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
						disabled={isBusy}
						onPress={verify}
					>
						<Text className="text-base font-medium text-primary-foreground">Entrar</Text>
					</Pressable>
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}
