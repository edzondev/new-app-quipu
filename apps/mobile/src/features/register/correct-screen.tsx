import { useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Pressable, Text, View } from "react-native";
import { parseCents } from "@/lib/amount";
import { useAppForm, useOneAtATime } from "@/lib/form";
import { Eyebrow } from "@/lib/ui";
import { Choice, kindLabel } from "./confirm";
import type { Movement } from "./interpret";

function checkAmount({ value }: { value: string }) {
	if (!value.trim()) return "Escribe un monto.";
	return parseCents(value) ? undefined : "Revisa el monto.";
}

/**
 * Correct the amount, full screen with the phone's keyboard. The check applies the amount and the
 * choice and goes back; nothing is saved here. The sheet that opened it hides meanwhile.
 */
export function CorrectScreen({
	movement,
	editing,
	onApply,
	onClose,
}: {
	movement: Movement;
	editing?: boolean;
	onApply: (movement: Movement) => void;
	onClose: () => void;
}) {
	const [current, setCurrent] = useState(movement);
	const form = useAppForm({
		defaultValues: {
			amount: movement.amountCents === null ? "" : (movement.amountCents / 100).toFixed(2),
		},
		onSubmit: ({ value }) => {
			const amountCents = parseCents(value.amount);
			// The validator already rejected anything that is not an amount.
			if (amountCents) onApply({ ...current, amountCents });
		},
	});
	const submit = useOneAtATime(form.handleSubmit);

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
						<Eyebrow>{kindLabel(current)}</Eyebrow>
						<form.AppField name="amount" validators={{ onSubmit: checkAmount }}>
							{(field) => (
								<field.AmountField
									autoFocus
									accessibilityLabel={kindLabel(current)}
									onSubmitEditing={submit}
								/>
							)}
						</form.AppField>
						<Text className="mb-4.5 font-sans text-base text-foreground">{current.note}</Text>
						<Choice movement={current} onChange={setCurrent} editing={editing} />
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
