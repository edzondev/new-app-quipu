import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { ConvexError } from "convex/values";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { TextField } from "@/components/ui/text-field";
import { CODE_LENGTH, otpDigits } from "@/features/auth/validation";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { finishDeletionSignOut } from "./sign-out";

// The sheet unmounts its content when it closes: each opening starts at the notice.
export function DeleteContent({
	email,
	date,
	lines,
	stillPaying,
	onClose,
}: {
	email: string;
	date: string;
	lines: string[];
	stillPaying: boolean;
	onClose: () => void;
}) {
	const [step, setStep] = useState<"notice" | "code">("notice");
	const [code, setCode] = useState("");
	const send = useMutation({ mutationFn: useConvexMutation(api.accountDeletion.requestCode) });
	const sendOnce = useSingleFlight(send.mutateAsync);
	const confirmCode = useConvexMutation(api.accountDeletion.confirm);
	const confirm = useMutation({
		// Signing out in here keeps «Eliminando…» until the app goes back to sign-in.
		mutationFn: async (otp: string) => {
			const result = await confirmCode({ code: otp });
			// A wrong or expired code comes back as a result: an error shows it like any other.
			if (!result.ok) throw new ConvexError(result.error);
			await finishDeletionSignOut();
		},
	});
	const confirmOnce = useSingleFlight(confirm.mutateAsync);
	const codeError = confirm.error
		? readError(confirm.error, "No pudimos eliminar tu cuenta. Intenta de nuevo.")
		: null;

	async function sendCode() {
		if (await sendOnce({})) setStep("code");
	}

	if (step === "code") {
		return (
			<View>
				<Text className="text-3xl font-semibold text-foreground">Revisa tu correo</Text>
				<Text className="mt-2 text-sm text-muted-foreground">
					Escribe el código que enviamos a{" "}
					<Text className="font-semibold text-foreground">{email}</Text>.
				</Text>
				<Text className="mt-5 text-xs text-muted-foreground">Código</Text>
				<TextField
					value={code}
					onChangeText={(text) => {
						setCode(otpDigits(text));
						confirm.reset();
					}}
					keyboardType="number-pad"
					autoComplete="one-time-code"
					autoFocus
					accessibilityLabel="Código de 6 dígitos"
					testID="delete-code-input"
				/>
				<FieldError>{codeError}</FieldError>
				<Text className="mt-2 text-[13px] text-muted-foreground">Vence en 5 minutos.</Text>
				<View className="mt-5 gap-2">
					<Button
						label={confirm.isPending ? "Eliminando…" : "Eliminar cuenta"}
						variant="warning"
						disabled={code.length < CODE_LENGTH || confirm.isPending}
						onPress={() => void confirmOnce(code)}
						testID="delete-confirm"
					/>
					<Button label="Cancelar" variant="secondary" onPress={onClose} />
				</View>
			</View>
		);
	}

	return (
		<View>
			<Text className="text-3xl font-semibold text-foreground">Eliminar tu cuenta</Text>
			<Text className="mt-2 text-sm text-muted-foreground">
				El {date} borraremos tu cuenta y tus datos en Quipu. Hasta ese día puedes cancelar.
			</Text>
			<View className="mt-4 gap-2">
				{lines.map((line) => (
					<Text key={line} className="text-sm text-foreground">
						{line}
					</Text>
				))}
			</View>
			{stillPaying ? (
				<View className="mt-4 gap-1">
					<Text className="text-sm font-semibold text-foreground">Tu Quipu Plus sigue activo.</Text>
					<Text className="text-sm text-muted-foreground">
						Cancélalo aparte para que no se te cobre.
					</Text>
					<View className="mt-2">
						<Button
							label="Administrar suscripción"
							variant="secondary"
							onPress={() => {
								onClose();
								router.push("/plan");
							}}
						/>
					</View>
				</View>
			) : null}
			<FieldError>
				{send.error
					? readError(send.error, "No pudimos enviar el código. Intenta de nuevo.")
					: null}
			</FieldError>
			<View className="mt-6 gap-2">
				<Button
					label={send.isPending ? "Enviando…" : "Enviar código"}
					variant="warning"
					disabled={send.isPending}
					onPress={() => void sendCode()}
				/>
				<Button label="Cancelar" variant="secondary" onPress={onClose} />
			</View>
		</View>
	);
}
