// Ajustes › Automático: «Avisos del banco», only where the phone can read them (Android).
import { router } from "expo-router";
import { View } from "react-native";
import { Chevron, Eyebrow, Group, GroupRow, RowValue } from "@/lib/ui";
import { DETECTS } from "../../../modules/quipu-detection";
import { useAccess } from "./use-access";

export function BankNoticesSection() {
	if (!DETECTS) return null;
	return <BankNotices />;
}

function BankNotices() {
	const { enabled } = useAccess();
	return (
		<>
			<View className="mt-6">
				<Eyebrow>Automático</Eyebrow>
			</View>
			<Group>
				<GroupRow
					icon="bank"
					name="Avisos del banco"
					onPress={() => router.push(enabled ? "/banks" : "/bank-access")}
				>
					<View className="flex-row items-center gap-1">
						{enabled ? <RowValue tone="muted">Activo</RowValue> : null}
						<Chevron />
					</View>
				</GroupRow>
			</Group>
		</>
	);
}
