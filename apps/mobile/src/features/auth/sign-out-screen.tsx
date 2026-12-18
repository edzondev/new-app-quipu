import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { authClient } from "@/lib/auth-client";
import { useOneAtATime } from "@/lib/form";
import { ErrorText } from "@/lib/ui";
import { getAuthErrorMessage } from "./sign-in-rules";

/** The error message for closing the session, or null when it closed. */
async function signOut() {
	try {
		const { error } = await authClient.signOut();
		return error ? getAuthErrorMessage(error) : null;
	} catch {
		// The call rejected instead of answering (no network).
		return getAuthErrorMessage(null);
	}
}

/**
 * Temporary Ajustes until flow 7: only «Cerrar sesión», the button master had on its placeholder.
 * Once the session closes, the root stack goes to Entrar and this screen is gone.
 */
export function SignOutScreen() {
	const [error, setError] = useState<string | null>(null);
	const leave = useOneAtATime(async () => setError(await signOut()));
	return (
		<View className="flex-1 justify-center gap-3 bg-background px-6 pt-safe pb-safe">
			<Pressable
				className="h-14 items-center justify-center rounded-full border-[1.5px] border-input"
				accessibilityRole="button"
				onPress={leave}
			>
				<Text className="text-base font-medium text-foreground">Cerrar sesión</Text>
			</Pressable>
			{error ? <ErrorText>{error}</ErrorText> : null}
		</View>
	);
}
