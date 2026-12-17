import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useState } from "react";
import { KeyboardAvoidingView, Pressable, Text, TextInput, View } from "react-native";
import * as z from "zod/mini";
import { parseCents } from "@/lib/amount";

const NAME_MAX = 40;

/** The name asked in Bienvenida. The server checks the same rule. */
const nameSchema = z
	.string()
	.check(
		z.trim(),
		z.minLength(1, "Escribe tu nombre."),
		z.maxLength(NAME_MAX, `Máximo ${NAME_MAX} caracteres.`),
	);

export function OnboardingScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const complete = useMutation(api.profiles.completeOnboarding);
	// An account made on the web before the name moved here already has one.
	const [name, setName] = useState(profile?.name ?? "");
	const [income, setIncome] = useState("");
	const [today, setToday] = useState("");
	const [first, setFirst] = useState(true);
	const [error, setError] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	async function submit() {
		const cleanName = nameSchema.safeParse(name);
		if (!cleanName.success) {
			setError(cleanName.error.issues[0]?.message ?? "");
			return;
		}
		const amount = parseCents(first ? income : today);
		if (amount === null) {
			setError("Revisa el monto.");
			return;
		}
		setError("");
		if (first) {
			setFirst(false);
			return;
		}
		const incomeCents = parseCents(income);
		setIsSaving(true);
		try {
			// When it saves, the profile gets a plan and the root layout opens the tabs.
			await complete({
				name: cleanName.data,
				cadence: "monthly",
				cycleStartDay: 1,
				...(incomeCents ? { incomeCents } : {}),
				todayCents: amount,
				split: { needs: 50, wants: 30, savings: 20 },
			});
		} catch (caught) {
			setError(
				caught instanceof ConvexError && typeof caught.data === "string"
					? caught.data
					: "No pudimos guardarlo. Inténtalo otra vez.",
			);
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-1.5 text-xs font-semibold tracking-widest text-muted-foreground">
						{first ? "1 DE 2" : "2 DE 2"}
					</Text>
					{first ? (
						<View className="mb-6">
							<Text className="mb-2 ml-1 text-sm font-medium text-foreground">Tu nombre</Text>
							<TextInput
								className="h-14 rounded-2xl bg-muted px-4.5 text-base text-foreground"
								cursorColorClassName="accent-primary"
								value={name}
								onChangeText={setName}
								autoCapitalize="words"
								autoComplete="name"
								textContentType="givenName"
							/>
						</View>
					) : null}
					<Text className="mb-2 text-3xl text-foreground">
						{first ? "¿Cuánto ganas?" : "¿Cuánto tienes hoy?"}
					</Text>
					<Text className="text-base text-muted-foreground">
						{first ? "Por ciclo de cobro." : "Lo que tienes ahora, sumando efectivo y cuentas."}
					</Text>
					<View className="mt-6 flex-row items-start py-5">
						<Text className="mt-2 mr-1.5 text-xl text-muted-foreground">S/</Text>
						<TextInput
							className="flex-1 text-6xl text-foreground"
							placeholderTextColorClassName="accent-muted-foreground"
							cursorColorClassName="accent-primary"
							accessibilityLabel={first ? "¿Cuánto ganas?" : "¿Cuánto tienes hoy?"}
							placeholder="0.00"
							value={first ? income : today}
							onChangeText={first ? setIncome : setToday}
							keyboardType="decimal-pad"
							onSubmitEditing={submit}
						/>
					</View>
					{error ? <Text className="text-sm text-warning-foreground">{error}</Text> : null}
				</View>
				<View className="gap-2.5 px-6 pb-6">
					<Pressable
						className="h-14 items-center justify-center rounded-full bg-primary disabled:opacity-60"
						disabled={isSaving}
						onPress={submit}
					>
						<Text className="text-base font-medium text-primary-foreground">
							{first ? "Continuar" : "Empezar"}
						</Text>
					</Pressable>
					{first ? null : (
						<Pressable
							className="h-14 items-center justify-center rounded-full border-[1.5px] border-input disabled:opacity-60"
							disabled={isSaving}
							onPress={() => {
								setFirst(true);
								setError("");
							}}
						>
							<Text className="text-base font-medium text-foreground">Volver</Text>
						</Pressable>
					)}
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}
