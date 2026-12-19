import { router } from "expo-router";
import { View } from "react-native";
import { Icon } from "@/lib/icons";
import { Button, Heading, Lead, Quote, SheetActions, TextButton } from "@/lib/ui";

/** A question without Quipu Plus: the server did not answer it, and this says why. */
export function PlusGateSheet({ quote, onClose }: { quote: string; onClose: () => void }) {
	return (
		<View className="flex-1">
			<Quote>{quote}</Quote>
			<View className="mt-3 mb-4 size-[76px] items-center justify-center self-center rounded-full bg-primary-soft">
				<Icon name="spark" size={30} colorClassName="accent-primary-strong" />
			</View>
			<Heading center>Esto es de Quipu Plus</Heading>
			<Lead center>Pregúntale a tu plata con tu voz y te respondo al instante.</Lead>
			<SheetActions>
				<Button
					label="Ver Quipu Plus"
					onPress={() => {
						onClose();
						router.push("/plus");
					}}
				/>
				<TextButton label="Ahora no" onPress={onClose} />
			</SheetActions>
		</View>
	);
}
