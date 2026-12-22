// Antes de seguir: the consent, before anything of the person's money. Whoever has not accepted the
// version in force sees it, with a new account or an old one.
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { ObserveInteractiveMarker } from "expo-observe";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSave } from "@/lib/form";
import { Button, CheckBox, EASE_OUT, Help, Lead, TextButton, Title } from "@/lib/ui";
import { ConsentArt } from "./art";
import { PRIVACY_URL, signOut, TERMS_URL } from "./settings-screen";

const SHAKE = {
	from: { transform: [{ translateX: 0 }] },
	"25%": { transform: [{ translateX: -5 }] },
	"50%": { transform: [{ translateX: 4 }] },
	"75%": { transform: [{ translateX: -2 }] },
	to: { transform: [{ translateX: 0 }] },
};

/** The box shakes if «Continuar» comes first. Once it is accepted, the root layout goes on. */
export function TermsScreen() {
	const accept = useMutation(api.profiles.acceptTerms);
	const { save, saving, error, setError } = useSave();
	const [consent, setConsent] = useState(false);
	const [shakes, setShakes] = useState(0);
	return (
		<View className="flex-1 bg-background pt-safe">
			<ObserveInteractiveMarker />
			<ScrollView className="flex-1" contentContainerClassName="px-8 pt-[114px]">
				<View className="mb-[30px] items-center">
					<ConsentArt tied={consent} />
				</View>
				<Title center>Antes de seguir</Title>
				<Lead center>Quipu trabaja con tus ingresos y gastos. Para eso necesita tu permiso.</Lead>
			</ScrollView>
			<View className="gap-1.5 px-6 pb-safe-or-[34px]">
				<Animated.View
					key={shakes}
					style={
						shakes
							? { animationName: SHAKE, animationDuration: 320, animationTimingFunction: EASE_OUT }
							: undefined
					}
				>
					<Pressable
						className="min-h-11 flex-row items-start gap-3 py-0.5"
						accessibilityRole="checkbox"
						accessibilityState={{ checked: consent }}
						onPress={() => {
							setConsent(!consent);
							setError("");
						}}
					>
						<CheckBox on={consent} />
						<Text className="flex-1 font-sans text-sm leading-[21px] text-foreground-soft">
							Tengo 18+ años, acepto los <LegalLink label="Términos" url={TERMS_URL} /> y la{" "}
							<LegalLink label="Privacidad" url={PRIVACY_URL} />, y autorizo tratar mis datos
							económicos en Quipu.
						</Text>
					</Pressable>
				</Animated.View>
				{error ? (
					<View className="mb-1.5 ml-9">
						<Help warn>{error}</Help>
					</View>
				) : null}
				<Button
					label="Continuar"
					waiting={saving}
					onPress={() => {
						if (!consent) {
							setError("Marca la casilla para continuar.");
							setShakes(shakes + 1);
							return;
						}
						void save(async () => {
							await accept({});
						});
					}}
				/>
				<TextButton label="Cerrar sesión" onPress={async () => setError(await signOut())} />
			</View>
		</View>
	);
}

/** Opens a legal text; touching it does not touch the checkbox around it. */
function LegalLink({ label, url }: { label: string; url: string }) {
	return (
		<Text
			className="font-sans-semibold text-primary-strong"
			accessibilityRole="link"
			onPress={() => void Linking.openURL(url)}
		>
			{label}
		</Text>
	);
}
