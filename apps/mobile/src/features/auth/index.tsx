// Acceso: Bienvenida, Crear cuenta, Código, Huella and Entrar. With test data: any code of six
// digits passes and the passkey only moves on.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { setProfile, setSession, signIn, useDemo } from "@/lib/demo";
import { Logo } from "@/lib/icons";
import {
	Button,
	CheckBox,
	EASE_OUT,
	easeOut,
	Field,
	Help,
	KeyboardAvoidingView,
	Lead,
	Strong,
	TextButton,
	Title,
	Toast,
	TopBar,
} from "@/lib/ui";
import { PasskeyArt, WelcomeArt } from "./art";

export {
	AlertsScreen,
	BankAppsScreen,
	BankScreen,
	EnvelopesScreen,
	PlusScreen,
	SettingsScreen,
} from "./settings-screen";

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

/** Crear cuenta: name, email and the consent, which shakes if «Continuar» comes first. */
export function SignUpScreen() {
	const demo = useDemo();
	// The prototype opens with its example account typed in.
	const [name, setName] = useState(demo.name);
	const [email, setEmail] = useState(demo.email);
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
				<Field
					label="Nombre"
					value={name}
					onChangeText={setName}
					autoComplete="given-name"
					textContentType="givenName"
					autoCapitalize="words"
				/>
				<Field
					label="Correo"
					value={email}
					onChangeText={setEmail}
					keyboardType="email-address"
					autoComplete="email"
					textContentType="emailAddress"
					autoCapitalize="none"
				/>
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
							Tengo 18+ años, acepto los{" "}
							<Text className="font-sans-semibold text-primary-strong">Términos</Text> y la{" "}
							<Text className="font-sans-semibold text-primary-strong">Privacidad</Text>, y autorizo
							tratar mis datos económicos en Quipu.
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
					onPress={() => {
						if (!consent) {
							setWarn(true);
							setShakes(shakes + 1);
							return;
						}
						setProfile(name, email);
						router.push({ pathname: "/code", params: { from: "sign-up" } });
					}}
				/>
			</View>
		</KeyboardAvoidingView>
	);
}

/** Código: six boxes over one hidden input. It checks itself at the sixth digit. */
export function CodeScreen() {
	const { from } = useLocalSearchParams<{ from?: string }>();
	const signingIn = from === "sign-in";
	const { email } = useDemo();
	// The prototype shows the sign-up code half typed.
	const [code, setCode] = useState(signingIn ? "" : "482");

	function change(text: string) {
		const digits = text.replace(/\D/g, "").slice(0, 6);
		setCode(digits);
		if (digits.length < 6) return;
		setTimeout(() => (signingIn ? signIn() : router.push("/passkey")), 260);
	}

	return (
		<KeyboardAvoidingView behavior="padding" className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<View className="px-6 pt-1">
				<Title>Revisa tu correo</Title>
				<Lead>
					Enviamos un código de 6 dígitos a <Strong>{email}</Strong>
				</Lead>
				<View className="mt-[22px] mb-2.5 flex-row gap-2">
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
						// Not opacity-0: Android hides a fully transparent input from the screen reader. Its text is
						// the color of the boxes, so it does not show through behind the first digit.
						className="absolute inset-0 text-muted opacity-[0.02]"
						value={code}
						onChangeText={change}
						keyboardType="number-pad"
						autoComplete="one-time-code"
						textContentType="oneTimeCode"
						maxLength={6}
						autoFocus
						caretHidden
						accessibilityLabel="Código de 6 dígitos"
					/>
				</View>
				<Help>Se verifica solo al completar los 6 dígitos.</Help>
				<View className="mt-1.5">
					<TextButton label="Reenviar código en 0:42" tone="muted" start />
				</View>
			</View>
		</KeyboardAvoidingView>
	);
}

/** Huella: offers a passkey on this phone. Both buttons go on to Configuración. */
export function PasskeyScreen() {
	return (
		<View className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<View className="mt-[58px] mb-[30px] items-center">
				<PasskeyArt />
			</View>
			<View className="px-8">
				<Title center>Entra con tu huella o rostro</Title>
				<Lead center>Una llave de acceso en este teléfono. Sin contraseñas que recordar.</Lead>
			</View>
			<View className="mt-auto gap-1.5 px-6 pb-safe-or-[34px]">
				<Button label="Activar" onPress={() => setSession("setup")} />
				<TextButton label="Ahora no" onPress={() => setSession("setup")} />
			</View>
		</View>
	);
}

/** Entrar: the fingerprint first; the email code below. */
export function SignInScreen() {
	const demo = useDemo();
	const [email, setEmail] = useState(demo.email);
	return (
		<KeyboardAvoidingView behavior="padding" className="flex-1 bg-background pt-safe">
			<TopBar onBack={router.back} />
			<ScrollView contentContainerClassName="px-6 pt-1" keyboardShouldPersistTaps="handled">
				<Title>Hola de nuevo</Title>
				<Lead>Entra en un toque con tu huella o rostro.</Lead>
				<View className="mt-7">
					<Button icon="fingerprint" label="Entrar con huella o rostro" onPress={signIn} />
				</View>
				<View className="mt-[30px] mb-0.5 flex-row items-center gap-3">
					<View className="h-px flex-1 bg-border" />
					<Text className="font-sans text-[13px] text-muted-foreground">o con tu correo</Text>
					<View className="h-px flex-1 bg-border" />
				</View>
				<Field
					label="Correo"
					value={email}
					onChangeText={setEmail}
					keyboardType="email-address"
					autoComplete="email"
					textContentType="emailAddress"
					autoCapitalize="none"
				/>
				<View className="mt-3.5">
					<Button
						label="Enviarme un código"
						variant="ghost"
						onPress={() => {
							setProfile(demo.name, email);
							router.push({ pathname: "/code", params: { from: "sign-in" } });
						}}
					/>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}
