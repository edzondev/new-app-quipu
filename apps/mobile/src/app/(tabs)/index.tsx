import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Pressable, Text, View } from "react-native";
import { authClient } from "@/lib/auth-client";

// Temporary: only proves the sign-in and Bienvenida flow end here. Inicio replaces it.
export default function HomePlaceholder() {
	const profile = useQuery(api.profiles.myProfile);
	return (
		<View className="flex-1 justify-center gap-6 bg-background px-6 pt-safe pb-safe">
			<Text className="text-3xl text-foreground">{profile?.name}</Text>
			<Pressable
				className="h-14 items-center justify-center rounded-full border-[1.5px] border-input"
				onPress={() => authClient.signOut()}
			>
				<Text className="text-base font-medium text-foreground">Cerrar sesión</Text>
			</Pressable>
		</View>
	);
}
