// Acceso: Bienvenida, Crear cuenta, Código and Entrar. Both ways in are a code sent by email.
import { useStore } from "@tanstack/react-form";
import { useNetworkState } from "expo-network";
import { ObserveInteractiveMarker } from "expo-observe";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { authClient, sendSignInCode } from "@/lib/auth-client";
import { showFieldError, useAppForm } from "@/lib/form";
import { Logo } from "@/lib/icons";
import { report } from "@/lib/report";
import {
	Button,
	CheckBox,
	EASE_OUT,
	easeOut,
	Help,
	KeyboardAvoidingView,
	Lead,
	Loading,
	OfflinePill,
	Strong,
	TextButton,
	Title,
	Toast,
	TopBar,
} from "@/lib/ui";
import { WelcomeArt } from "./art";
import { PRIVACY_URL, TERMS_URL } from "./settings-screen";
import {
	type AuthError,
	emailSchema,
	formatCountdown,
	getAuthErrorMessage,
	nameSchema,
	otpSchema,
} from "./sign-in-rules";

export {
	EnvelopesErrorBoundary,
	EnvelopesScreen,
	SettingsErrorBoundary,
	SettingsScreen,
} from "./settings-screen";
export { nameSchema } from "./sign-in-rules";

const RESEND_WAIT_MS = 90_000;

/** What to tell the person. An error without words of its own also goes to the logs. */
function explain(place: string, error: AuthError) {
	const message = getAuthErrorMessage(error);
	if (message === getAuthErrorMessage(null)) report(place, error);
	return message;
}

/** Sends a code to an email. Gives the error message, or null when it was sent. */
async function requestCode(email: string) {
	try {
		const { error } = await sendSignInCode(email);
		return error ? explain("pedir código", error) : null;
	} catch (caught) {
		// The call rejected instead of answering (no network).
		report("pedir código", caught);
		return getAuthErrorMessage(null);
	}
}

const headline = FadeInDown.duration(600)
	.delay(250)
	.easing(easeOut)
	.withInitialValues({ transform: [{ translateY: 12 }] });

/** Bienvenida: the quipu draws itself under «Dilo y queda anotado.». */
export function WelcomeScreen() {
	return (
		<View className="flex-1 bg-background px-6 pt-safe-offset-4 pb-safe-or-[34px]">
			<View className="flex-row items-center gap-2">
				<Logo size={28} />
				<Text className="font-display-medium text-[22px] text-foreground">Quipu</Text>
			</View>
			<View className="mt-[58px] items-center">
				<WelcomeArt />
			</View>
			<View className="flex-1" />
			<Animated.View entering={headline}>
				<Text className="text-center font-display text-4xl leading-10 tracking-[-0.65px] text-foreground">
					Dilo y queda anotado.
				</Text>
				<View className="mt-3">
					<Lead center>Tus gastos por voz, repartidos en sobres 50·30·20.</Lead>
				</View>
			</Animated.View>
			<View className="mt-[22px] gap-1.5">
				<Button label="Empezar" onPress={() => router.push("/sign-up")} />
				<TextButton label="Ya tengo cuenta" onPress={() => router.push("/sign-in")} />
			</View>
			<Toast place="screen" />
			<ObserveInteractiveMarker />
		</View>
	);
}

const SHAKE = {
	from: { transform: [{ translateX: 0 }] },
	"25%": { transform: [{ translateX: -5 }] },
	"50%": { transform: [{ translateX: 4 }] },
	"75%": { transform: [{ translateX: -2 }] },
	to: { transform: [{ translateX: 0 }] },
};

const EMAIL_INPUT = {
	keyboardType: "email-address",
	autoComplete: "email",
	textContentType: "emailAddress",
	autoCapitalize: "none",
	autoCorrect: false,
} as const;

/** Crear cuenta: name, email and the consent, which shakes if «Continuar» comes first. */
export function SignUpScreen() {
	const form = useAppForm({
		defaultValues: { name: "", email: "" },
		onSubmit: async ({ value, formApi }) => {
			const email = value.email.trim();
			const error = await requestCode(email);
			if (error) showFieldError(formApi, "email", error);
			else router.push({ pathname: "/code", params: { email, name: value.name.trim() } });
		},
	});
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
	const [consent, setConsent] = useState(false);
	const [warn, setWarn] = useState(false);
	const [shakes, setShakes] = useState(0);
	return (
		<KeyboardAvoidingView behavior="padding" className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-6 pt-1"
				keyboardShouldPersistTaps="handled"
			>
				<Title>Crea tu cuenta</Title>
				<Lead>Sin contraseña: te enviamos un código a tu correo.</Lead>
				<form.AppField name="name" validators={{ onSubmit: nameSchema }}>
					{(field) => (
						<field.TextField
							label="Nombre"
							autoComplete="given-name"
							textContentType="givenName"
							autoCapitalize="words"
						/>
					)}
				</form.AppField>
				<form.AppField name="email" validators={{ onSubmit: emailSchema }}>
					{(field) => <field.TextField label="Correo" {...EMAIL_INPUT} />}
				</form.AppField>
			</ScrollView>
			<View className="gap-1.5 px-6 pb-safe-or-[34px]">
				<Animated.View
					key={shakes}
					style={
						shakes
							? { animationName: SHAKE, animationDuration: 320, animationTimingFunction: EASE_OUT }
							: undefined
					}
				>
					<Pressable
						className="min-h-11 flex-row items-start gap-3 py-0.5"
						accessibilityRole="checkbox"
						accessibilityState={{ checked: consent }}
						onPress={() => {
							setConsent(!consent);
							setWarn(false);
						}}
					>
						<CheckBox on={consent} />
						<Text className="flex-1 font-sans text-sm leading-[21px] text-foreground-soft">
							Tengo 18+ años, acepto los <LegalLink label="Términos" url={TERMS_URL} /> y la{" "}
							<LegalLink label="Privacidad" url={PRIVACY_URL} />, y autorizo tratar mis datos
							económicos en Quipu.
						</Text>
					</Pressable>
				</Animated.View>
				{warn ? (
					<View className="mb-1.5 ml-9">
						<Help warn>Marca la casilla para continuar.</Help>
					</View>
				) : null}
				<Button
					label="Continuar"
					waiting={isSubmitting}
					onPress={() => {
						if (!consent) {
							setWarn(true);
							setShakes(shakes + 1);
							return;
						}
						void form.handleSubmit();
					}}
				/>
			</View>
		</KeyboardAvoidingView>
	);
}

/** Opens a legal text; touching it does not touch the checkbox around it. */
function LegalLink({ label, url }: { label: string; url: string }) {
	return (
		<Text
			className="font-sans-semibold text-primary-strong"
			accessibilityRole="link"
			onPress={() => void Linking.openURL(url)}
		>
			{label}
		</Text>
	);
}

/**
 * Código: six boxes over one hidden input. It checks itself at the sixth digit. `name` comes from Crear
 * cuenta: the account is made with it when the code is right.
 */
export function CodeScreen() {
	const { email = "", name } = useLocalSearchParams<{ email?: string; name?: string }>();
	// The code was sent right before this screen appeared.
	const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_WAIT_MS);
	const [now, setNow] = useState(() => Date.now());
	const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
	const isWaiting = secondsLeft > 0;

	useEffect(() => {
		if (!isWaiting) return;
		const id = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(id);
	}, [isWaiting]);

	const [isRight, setIsRight] = useState(false);
	const form = useAppForm({
		defaultValues: { code: "" },
		onSubmit: async ({ value, formApi }) => {
			try {
				// When it is right the session changes, and the root layout leaves this screen.
				const { error } = await authClient.signIn.emailOtp({ email, otp: value.code, name });
				if (!error) {
					setIsRight(true);
					return;
				}
				showFieldError(formApi, "code", explain("verificar código", error));
			} catch (caught) {
				report("verificar código", caught);
				showFieldError(formApi, "code", getAuthErrorMessage(null));
			}
		},
	});
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
	const session = authClient.useSession();
	const { isConnected, isInternetReachable } = useNetworkState();
	async function resend() {
		const error = await requestCode(email);
		if (error) {
			showFieldError(form, "code", error);
			return;
		}
		form.reset();
		const start = Date.now();
		setResendAt(start + RESEND_WAIT_MS);
		setNow(start);
	}

	// Opened from a link, without asking for a code before.
	if (!email) return <Redirect href="/welcome" />;
	return (
		<KeyboardAvoidingView behavior="padding" className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<View className="px-6 pt-1">
				<Title>Revisa tu correo</Title>
				<Lead>
					Enviamos un código de 6 dígitos a <Strong>{email}</Strong>
				</Lead>
				<form.AppField name="code" validators={{ onSubmit: otpSchema }}>
					{(field) => {
						const code = field.state.value;
						return (
							<View className="mt-[22px] mb-2.5">
								<View className="flex-row gap-2">
									{[0, 1, 2, 3, 4, 5].map((index) => (
										<View
											key={index}
											className={
												index === Math.min(code.length, 5) && code.length < 6
													? "h-[60px] flex-1 basis-0 items-center justify-center rounded-[14px] border-[1.5px] border-foreground bg-muted"
													: "h-[60px] flex-1 basis-0 items-center justify-center rounded-[14px] border-[1.5px] border-muted bg-muted"
											}
										>
											<Text className="font-sans text-[26px] text-foreground tabular-nums">
												{code[index] ?? ""}
											</Text>
										</View>
									))}
									<TextInput
										// Not opacity-0: Android hides a fully transparent input from the screen reader. Its
										// text is the color of the boxes, so it does not show through behind the first digit.
										className="absolute inset-0 text-muted opacity-[0.02]"
										value={code}
										onChangeText={(text) => {
											const digits = text.replace(/\D/g, "").slice(0, 6);
											field.handleChange(digits);
											// Not a button that waits: a second send of the same code would show a false error.
											if (digits.length === 6 && !form.state.isSubmitting && !isRight) {
												void form.handleSubmit();
											}
										}}
										keyboardType="number-pad"
										autoComplete="one-time-code"
										textContentType="oneTimeCode"
										maxLength={6}
										autoFocus
										caretHidden
										accessibilityLabel="Código de 6 dígitos"
									/>
								</View>
								<field.FieldError />
							</View>
						);
					}}
				</form.AppField>
				{isRight && !session.isPending && !session.data ? (
					// The code was right and used up, but the session did not arrive: only that is asked again.
					<>
						<Help warn>{getAuthErrorMessage(null)}</Help>
						<TextButton label="Reintentar" start onPress={() => void session.refetch()} />
					</>
				) : isSubmitting || isRight ? (
					<View className="items-center">
						<Loading />
						{isConnected === false || isInternetReachable === false ? <OfflinePill /> : null}
					</View>
				) : (
					<>
						<Help>Se verifica solo al completar los 6 dígitos.</Help>
						<View className="mt-1.5">
							{isWaiting ? (
								<TextButton
									label={`Reenviar código en ${formatCountdown(secondsLeft)}`}
									tone="muted"
									start
								/>
							) : (
								<TextButton label="Reenviar código" start onPress={resend} />
							)}
						</View>
					</>
				)}
			</View>
		</KeyboardAvoidingView>
	);
}

/** Entrar: the same code by email, for an account that already exists. */
export function SignInScreen() {
	const form = useAppForm({
		defaultValues: { email: "" },
		onSubmit: async ({ value, formApi }) => {
			const email = value.email.trim();
			const error = await requestCode(email);
			if (error) showFieldError(formApi, "email", error);
			else router.push({ pathname: "/code", params: { email } });
		},
	});
	return (
		<KeyboardAvoidingView behavior="padding" className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView contentContainerClassName="px-6 pt-1" keyboardShouldPersistTaps="handled">
				<Title>Hola de nuevo</Title>
				<Lead>Sin contraseña: te enviamos un código a tu correo.</Lead>
				<form.AppField name="email" validators={{ onSubmit: emailSchema }}>
					{(field) => <field.TextField label="Correo" {...EMAIL_INPUT} />}
				</form.AppField>
				<View className="mt-3.5">
					<form.AppForm>
						<form.SubmitButton label="Enviarme un código" />
					</form.AppForm>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
