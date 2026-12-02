import * as Linking from "expo-linking";
import { Pressable, Text, View } from "react-native";
import { PRIVACY_URL, TERMS_URL } from "@/features/settings/links";

export function LegalLinks() {
	return (
		<View className="flex-row justify-center gap-7 pb-1.5">
			<Pressable
				accessibilityRole="link"
				className="min-h-11 justify-center active:opacity-60"
				onPress={() => void Linking.openURL(TERMS_URL)}
			>
				<Text className="text-xs text-muted-foreground">Términos</Text>
			</Pressable>
			<Pressable
				accessibilityRole="link"
				className="min-h-11 justify-center active:opacity-60"
				onPress={() => void Linking.openURL(PRIVACY_URL)}
			>
				<Text className="text-xs text-muted-foreground">Privacidad</Text>
			</Pressable>
		</View>
	);
}
