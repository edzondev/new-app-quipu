// What covers Quipu while it is locked. A modal, so it is also over an open sheet.
import { Modal, View } from "react-native";
import { Icon } from "@/lib/icons";
import { Button, Lead, Title } from "@/lib/ui";
import { useAppLock } from "./use-app-lock";

export function AppLock() {
	const { locked, unlock } = useAppLock();
	return (
		<Modal
			visible={locked}
			animationType="none"
			statusBarTranslucent
			navigationBarTranslucent
			// Back does not open it.
			onRequestClose={() => undefined}
		>
			<View className="flex-1 bg-background">
				<View className="mt-[170px] mb-[30px] size-[150px] items-center justify-center self-center rounded-full bg-warm">
					<Icon name="finger" size={80} colorClassName="accent-primary" />
				</View>
				<View className="px-8">
					<Title center>Quipu está bloqueado</Title>
					<Lead center>Usa tu huella, tu rostro o el bloqueo de tu teléfono.</Lead>
				</View>
				<View className="absolute inset-x-6 bottom-safe-or-[34px]">
					<Button label="Desbloquear" icon="finger" onPress={unlock} />
				</View>
			</View>
		</Modal>
	);
}
