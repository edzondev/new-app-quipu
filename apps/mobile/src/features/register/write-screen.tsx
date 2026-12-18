import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, KeyboardAvoidingView, Pressable, ScrollView, View } from "react-native";
import { useAppForm } from "@/lib/form";
import { Confirm, useDrafts } from "./confirm";
import { CorrectScreen } from "./correct-screen";
import { interpret } from "./interpret";

/**
 * T: one line of text and, under it, what was understood, with the same confirmation as the voice.
 * While saving, and once part of it is saved, the line is locked: editing it would load what was
 * understood again, and could repeat what was saved.
 */
export function WriteScreen() {
	const router = useRouter();
	const [correcting, setCorrecting] = useState<number | null>(null);
	const drafts = useDrafts(() => router.back());
	const form = useAppForm({ defaultValues: { text: "" } });
	const correctingDraft = correcting === null ? undefined : drafts.drafts[correcting];

	return (
		<View className="flex-1 bg-background pt-safe pb-safe">
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				<View className="h-13 flex-row items-center px-2">
					<Pressable
						className="size-11 items-center justify-center"
						accessibilityRole="button"
						accessibilityLabel="Cerrar"
						onPress={() => router.back()}
					>
						<Image
							source={require("@/assets/mira/close.png")}
							className="size-6"
							tintColorClassName="accent-foreground"
						/>
					</Pressable>
				</View>
				<ScrollView
					className="flex-1"
					contentContainerClassName="px-6 pb-6"
					keyboardShouldPersistTaps="handled"
				>
					<form.AppField
						name="text"
						listeners={{ onChange: ({ value }) => drafts.load(interpret(value)) }}
					>
						{(field) => (
							<field.TextField
								autoFocus
								editable={!drafts.saving && !drafts.savedSome}
								accessibilityLabel="Escribir"
								returnKeyType="done"
							/>
						)}
					</form.AppField>
					{drafts.drafts.length > 0 ? (
						<View className="mt-3">
							<Confirm
								drafts={drafts.drafts}
								saving={drafts.saving}
								size="small"
								onChange={drafts.change}
								onCorrect={setCorrecting}
								onSave={drafts.save}
							/>
						</View>
					) : null}
				</ScrollView>
			</KeyboardAvoidingView>
			{correcting !== null && correctingDraft ? (
				<CorrectScreen
					movement={correctingDraft.movement}
					onApply={(movement) => {
						drafts.change(correcting, movement);
						setCorrecting(null);
					}}
					onClose={() => setCorrecting(null)}
				/>
			) : null}
		</View>
	);
}
