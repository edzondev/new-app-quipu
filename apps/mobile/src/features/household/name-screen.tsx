import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { NAME_MAX, nameSchema } from "@quipu/backend/shared/name";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { KeyboardAvoidingView } from "@/components/ui/keyboard-avoiding-view";
import { TextField } from "@/components/ui/text-field";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";

/**
 * Who joined Nuestro espacio without Primeros pasos has no name, and the partner would see «Alguien».
 * A screen and not a sheet: a sheet can be swiped away, and this one only goes once the name is saved.
 */
export function NameScreen() {
	const insets = useSafeAreaInsets();
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState<string | null>(null);
	const save = useMutation({ mutationFn: useConvexMutation(api.profiles.setName) });
	const saveOnce = useSingleFlight(save.mutateAsync);
	const error = nameError ?? (save.error ? readError(save.error) : null);

	function submit() {
		const parsed = nameSchema.safeParse(name);
		setNameError(parsed.success ? null : parsed.error.issues[0].message);
		// Saved, the profile has a name and the tabs show in place of this screen.
		if (parsed.success) void saveOnce({ name: parsed.data });
	}

	return (
		<KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
			<View className="flex-1 px-6" style={{ paddingTop: insets.top + 24 }}>
				<Text className="text-4xl leading-[40px] font-semibold text-foreground">
					¿Cómo te llamas?
				</Text>
				<Text className="mt-7 text-[13.5px] font-medium text-muted-foreground">Tu nombre</Text>
				<TextField
					value={name}
					onChangeText={(text) => {
						setName(text);
						setNameError(null);
						save.reset();
					}}
					placeholder="Tu nombre"
					autoCapitalize="words"
					autoComplete="given-name"
					textContentType="givenName"
					maxLength={NAME_MAX}
					autoFocus
					accessibilityLabel="Tu nombre"
					testID="household-name-input"
				/>
				<FieldError>{error}</FieldError>
			</View>
			<View className="px-6 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
				<Button
					label="Continuar"
					loading={save.isPending}
					onPress={submit}
					testID="household-name-save"
				/>
			</View>
		</KeyboardAvoidingView>
	);
}
