import { getAuthErrorMessage } from "@quipu/backend/shared/auth-errors";
import { normalizeEmail } from "@quipu/backend/shared/email";
import { NAME_MAX } from "@quipu/backend/shared/name";
import { setItemAsync } from "expo-secure-store";
import { useEffect, useState } from "react";
import { Linking, Pressable, Text, TextInput, type TextInputProps, View } from "react-native";
import { authClient } from "./auth";
import { Button, clay, Icon, ink, LinkButton, Screen, styles, Warning } from "./ui";

function Field({ label, ...props }: TextInputProps & { label: string }) {
	const [focus, setFocus] = useState(false);
	return (
		<>
			<Text
				style={[
					styles.text,
					{ marginTop: 22, marginHorizontal: 4, marginBottom: 8, fontSize: 13, color: "#6D645D" },
				]}
			>
				{label}
			</Text>
			<TextInput
				{...props}
				accessibilityLabel={label}
				cursorColor={clay}
				onFocus={() => setFocus(true)}
				onBlur={() => setFocus(false)}
				style={[styles.field, focus && { borderWidth: 2, borderColor: ink }, props.style]}
			/>
		</>
	);
}

function Resend({ sentAt, onPress, busy }: { sentAt: number; onPress: () => void; busy: boolean }) {
	const [now, setNow] = useState(() => Date.now());
	const seconds = Math.max(0, Math.ceil((sentAt + 90000 - now) / 1000));
	const waiting = seconds > 0;
	useEffect(() => {
		if (!waiting) return;
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [waiting]);
	return (
		<LinkButton
			disabled={busy || waiting}
			title={
				waiting
					? `Reenviar en ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
					: "Reenviar código"
			}
			onPress={onPress}
		/>
	);
}

export function Register() {
	const [login, setLogin] = useState(false);
	const [name, setName] = useState("");
	const [emailInput, setEmail] = useState("");
	const email = normalizeEmail(emailInput);
	const [accepted, setAccepted] = useState(false);
	const [sentAt, setSentAt] = useState(0);
	const [otp, setOtp] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const canSend = email !== "" && (login || (accepted && name.trim() !== ""));
	async function submit(verify: boolean) {
		if (busy || !canSend) return;
		setBusy(true);
		setError("");
		try {
			if (verify && !login)
				await setItemAsync("quipu.registration", JSON.stringify({ email, name: name.trim() }));
			const result = verify
				? await authClient.signIn.emailOtp({ email, otp })
				: await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
			if (result.error) setError(getAuthErrorMessage(result.error));
			else if (!verify) {
				setSentAt(Date.now());
				setOtp("");
			}
		} catch {
			setError(getAuthErrorMessage(null));
		} finally {
			setBusy(false);
		}
	}
	if (sentAt)
		return (
			<Screen>
				<Text style={styles.title}>Revisa tu correo</Text>
				<Text style={styles.sub}>Te mandamos un código de 6 dígitos a {email}.</Text>
				<Field
					label="Código de 6 dígitos"
					value={otp}
					inputMode="numeric"
					autoFocus
					autoComplete="sms-otp"
					editable={!busy}
					onChangeText={(value) => setOtp(value.replace(/\D/g, "").slice(0, 6))}
					style={{
						textAlign: "center",
						letterSpacing: 8,
						fontSize: 26,
						fontFamily: "IBMPlexMono400",
					}}
				/>
				<Text style={[styles.hint, { marginVertical: 12 }]}>Vence en 5 minutos.</Text>
				<Warning message={error} />
				<Button title="Entrar" disabled={busy || otp.length !== 6} onPress={() => submit(true)} />
				<Resend key={sentAt} sentAt={sentAt} busy={busy} onPress={() => submit(false)} />
				<LinkButton
					title="Cambiar correo"
					disabled={busy}
					onPress={() => {
						setError("");
						setSentAt(0);
					}}
				/>
			</Screen>
		);
	return (
		<Screen>
			<View style={{ marginTop: 8 }}>
				<Icon name="logo" size={52} />
			</View>
			<Text style={styles.title}>{login ? "Entrar" : "Crea tu cuenta"}</Text>
			{!login && (
				<Field
					label="Nombre"
					autoComplete="name"
					autoCapitalize="words"
					editable={!busy}
					value={name}
					onChangeText={setName}
					maxLength={NAME_MAX}
				/>
			)}
			<Field
				label="Correo"
				inputMode="email"
				autoComplete="email"
				autoCapitalize="none"
				autoCorrect={false}
				editable={!busy}
				value={emailInput}
				onChangeText={setEmail}
			/>
			{!login && (
				<Pressable
					disabled={busy}
					accessibilityRole="checkbox"
					accessibilityState={{ checked: accepted }}
					onPress={() => setAccepted(!accepted)}
					style={[
						styles.row,
						{
							gap: 14,
							alignItems: "flex-start",
							minHeight: 64,
							marginTop: 14,
							paddingVertical: 12,
							paddingHorizontal: 4,
						},
					]}
				>
					<View
						style={[
							styles.center,
							{ width: 26, height: 26, borderRadius: 8 },
							accepted ? { backgroundColor: ink } : { borderColor: "#7B7169", borderWidth: 2 },
						]}
					>
						{accepted && <Icon name="check" size={16} />}
					</View>
					<Text style={[styles.sub, { flex: 1, marginTop: 0, color: ink }]}>
						Acepto que Kipu use mis datos económicos para armar mi presupuesto.
					</Text>
				</Pressable>
			)}
			<Warning message={error} />
			<View style={{ marginTop: 14 }}>
				<Button
					title={login ? "Entrar" : "Crear cuenta"}
					disabled={busy || !canSend}
					onPress={() => submit(false)}
				/>
			</View>
			<View style={[styles.row, styles.center, { gap: 2, minHeight: 60, marginTop: 6 }]}>
				{!login && <Text style={styles.hint}>¿Ya tienes cuenta?</Text>}
				<Pressable
					accessibilityRole="button"
					disabled={busy}
					onPress={() => {
						setLogin(!login);
						setError("");
					}}
					style={[styles.row, { minHeight: 48, paddingHorizontal: 10, gap: 2 }]}
				>
					<Text style={[styles.text, { fontSize: 14.5 }]}>
						{login ? "Crea tu cuenta" : "Entrar"}
					</Text>
					<Icon name="next" size={16} />
				</Pressable>
			</View>
			<View className="flex-1" />
			<View style={[styles.row, styles.center]}>
				{[
					["Términos", "terminos"],
					["Privacidad", "privacidad"],
				].map(([title, path]) => (
					<Pressable
						key={path}
						accessibilityRole="link"
						onPress={() =>
							Linking.openURL("https://quipu-finance.app/" + path).catch(() =>
								setError(getAuthErrorMessage(null)),
							)
						}
						style={[styles.center, { minHeight: 44, paddingHorizontal: 12 }]}
					>
						<Text style={styles.hint}>{title}</Text>
					</Pressable>
				))}
			</View>
		</Screen>
	);
}
