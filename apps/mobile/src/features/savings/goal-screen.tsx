import { Image, Modal, Pressable, Text, View } from "react-native";
import * as z from "zod/mini";
import { amountSchema, parseCents } from "@/lib/amount";
import { showFieldError, useAppForm, useOneAtATime } from "@/lib/form";
import { Eyebrow, KeyboardAvoidingView, errorText } from "@/lib/ui";

/** The field limits it to 40 characters, as the server. */
const nameSchema = z.string().check(z.trim(), z.minLength(1, "Ponle un nombre."));

/**
 * A goal's full screen with the phone's keyboard, laid out as Corregir. «Nueva meta» asks the name
 * and the amount; Nombre, Meta and Aportar ask one. The check runs `onSubmit`, which closes the
 * screen; if it throws, its error shows under the field.
 */
export function GoalScreen({
	label,
	name,
	amount,
	note,
	onSubmit,
	onClose,
}: {
	label: string;
	/** Asks the name, starting with this text. */
	name?: string;
	/** Asks an amount, starting with these cents (null: empty). */
	amount?: number | null;
	/** The goal under the amount, as the concept in Corregir. */
	note?: string;
	/** `cents` is null only when this screen does not ask an amount: the check rejects anything else. */
	onSubmit: (typed: { name: string; cents: number | null }) => Promise<void> | void;
	onClose: () => void;
}) {
	const form = useAppForm({
		defaultValues: {
			name: name ?? "",
			amount: amount ? (amount / 100).toFixed(2) : "",
		},
		onSubmit: async ({ value, formApi }) => {
			try {
				await onSubmit({ name: value.name.trim(), cents: parseCents(value.amount) });
			} catch (caught) {
				showFieldError(formApi, amount === undefined ? "name" : "amount", errorText(caught));
			}
		},
	});
	const submit = useOneAtATime(form.handleSubmit);
	// Asked with the name, this is «Nueva meta» and the amount is its Meta.
	const amountLabel = name === undefined ? label : "Meta";

	return (
		<Modal
			visible
			animationType="slide"
			statusBarTranslucent
			navigationBarTranslucent
			onRequestClose={onClose}
		>
			<View className="flex-1 bg-background pt-safe pb-safe">
				<KeyboardAvoidingView behavior="padding" className="flex-1">
					<View className="h-13 flex-row items-center px-2">
						<Pressable
							className="size-11 items-center justify-center"
							accessibilityRole="button"
							accessibilityLabel="Cerrar"
							onPress={onClose}
						>
							<Image
								source={require("@/assets/mira/close.png")}
								className="size-6"
								tintColorClassName="accent-foreground"
							/>
						</Pressable>
					</View>
					<View className="flex-1 px-6">
						<Eyebrow>{label}</Eyebrow>
						{name === undefined ? null : (
							<View className="mt-3">
								<form.AppField name="name" validators={{ onSubmit: nameSchema }}>
									{(field) => (
										<field.TextField
											autoFocus
											placeholder="Nombre"
											accessibilityLabel="Nombre"
											maxLength={40}
											onSubmitEditing={submit}
										/>
									)}
								</form.AppField>
							</View>
						)}
						{amount === undefined ? null : (
							<form.AppField name="amount" validators={{ onSubmit: amountSchema }}>
								{(field) => (
									<field.AmountField
										autoFocus={name === undefined}
										accessibilityLabel={amountLabel}
										onSubmitEditing={submit}
									/>
								)}
							</form.AppField>
						)}
						{note ? (
							<Text className="mb-4.5 font-sans text-base text-foreground">{note}</Text>
						) : null}
					</View>
					<View className="items-end px-6 pb-6">
						<Pressable
							className="size-14 items-center justify-center rounded-full bg-primary"
							accessibilityRole="button"
							accessibilityLabel="Listo"
							onPress={submit}
						>
							<Image
								source={require("@/assets/mira/check.png")}
								className="size-6"
								tintColorClassName="accent-primary-foreground"
							/>
						</Pressable>
					</View>
				</KeyboardAvoidingView>
			</View>
		</Modal>
	);
}
