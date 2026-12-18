import { api } from "@quipu/backend/convex/_generated/api";
import { useStore } from "@tanstack/react-form";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as z from "zod/mini";
import { parseCents } from "@/lib/amount";
import { showFieldError, useAppForm, useOneAtATime } from "@/lib/form";
import { KeyboardAvoidingView } from "@/lib/ui";

const NAME_MAX = 40;

/** The name asked in Bienvenida. The server checks the same rule. */
const nameSchema = z
	.string()
	.check(
		z.trim(),
		z.minLength(1, "Escribe tu nombre."),
		z.maxLength(NAME_MAX, `Máximo ${NAME_MAX} caracteres.`),
	);

/** Ingreso and Hoy: any amount, 0 included. */
const amountSchema = z
	.string()
	.check(z.refine((value) => parseCents(value) !== null, "Revisa el monto."));

export function OnboardingScreen() {
	const profile = useQuery(api.profiles.myProfile);
	const complete = useMutation(api.profiles.completeOnboarding);
	const [first, setFirst] = useState(true);
	const form = useAppForm({
		// An account made on the web before the name moved here already has one.
		defaultValues: { name: profile?.name ?? "", income: "", today: "" },
		onSubmit: async ({ value, formApi }) => {
			if (first) {
				setFirst(false);
				return;
			}
			const incomeCents = parseCents(value.income);
			const todayCents = parseCents(value.today);
			// The field validators already rejected anything that is not an amount.
			if (incomeCents === null || todayCents === null) return;
			try {
				// When it saves, the profile gets a plan and the root layout opens the tabs.
				await complete({
					name: value.name.trim(),
					cadence: "monthly",
					cycleStartDay: 1,
					...(incomeCents ? { incomeCents } : {}),
					todayCents,
					split: { needs: 50, wants: 30, savings: 20 },
				});
			} catch (caught) {
				showFieldError(
					formApi,
					"today",
					caught instanceof ConvexError && typeof caught.data === "string"
						? caught.data
						: "No pudimos guardarlo. Inténtalo otra vez.",
				);
			}
		},
	});
	const submit = useOneAtATime(form.handleSubmit);
	const isSubmitting = useStore(form.store, (state) => state.isSubmitting);

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="flex-1 px-6 pt-14">
					<Text className="mb-1.5 text-xs font-semibold tracking-widest text-muted-foreground">
						{first ? "1 DE 2" : "2 DE 2"}
					</Text>
					{first ? (
						<View className="mb-6">
							<form.AppField name="name" validators={{ onSubmit: nameSchema }}>
								{(field) => (
									<field.TextField
										label="Tu nombre"
										autoCapitalize="words"
										autoComplete="name"
										textContentType="givenName"
									/>
								)}
							</form.AppField>
						</View>
					) : null}
					<Text className="mb-2 text-3xl text-foreground">
						{first ? "¿Cuánto ganas?" : "¿Cuánto tienes hoy?"}
					</Text>
					<Text className="mb-6 text-base text-muted-foreground">
						{first ? "Por ciclo de cobro." : "Lo que tienes ahora, sumando efectivo y cuentas."}
					</Text>
					{first ? (
						<form.AppField name="income" validators={{ onSubmit: amountSchema }}>
							{(field) => (
								<field.AmountField accessibilityLabel="¿Cuánto ganas?" onSubmitEditing={submit} />
							)}
						</form.AppField>
					) : (
						<form.AppField name="today" validators={{ onSubmit: amountSchema }}>
							{(field) => (
								<field.AmountField
									accessibilityLabel="¿Cuánto tienes hoy?"
									onSubmitEditing={submit}
								/>
							)}
						</form.AppField>
					)}
				</View>
				<View className="gap-2.5 px-6 pb-6">
					<Pressable
						className="h-14 items-center justify-center rounded-full bg-primary disabled:opacity-60"
						disabled={isSubmitting}
						onPress={submit}
					>
						<Text className="text-base font-medium text-primary-foreground">
							{first ? "Continuar" : "Empezar"}
						</Text>
					</Pressable>
					{first ? null : (
						<Pressable
							className="h-14 items-center justify-center rounded-full border-[1.5px] border-input disabled:opacity-60"
							disabled={isSubmitting}
							onPress={() => setFirst(true)}
						>
							<Text className="text-base font-medium text-foreground">Volver</Text>
						</Pressable>
					)}
				</View>
			</KeyboardAvoidingView>
		</View>
	);
}
