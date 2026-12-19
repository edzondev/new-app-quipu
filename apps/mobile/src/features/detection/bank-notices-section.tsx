// Ajustes › Automático: «Avisos del banco», only where the phone can read them (Android). Noting
// them is Quipu Plus: without it, the row opens Plus.
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { router } from "expo-router";
import { View } from "react-native";
import { Chevron, Eyebrow, Group, GroupRow, Pill, RowValue } from "@/lib/ui";
import { DETECTS } from "../../../modules/quipu-detection";
import { useAccess } from "./use-access";

export function BankNoticesSection() {
	if (!DETECTS) return null;
	return <BankNotices />;
}

function BankNotices() {
	const { enabled } = useAccess();
	const plus = useQuery(api.plus.status);
	const free = plus === null;
	return (
		<>
			<View className="mt-6">
				<Eyebrow>Automático</Eyebrow>
			</View>
			<Group>
				<GroupRow
					icon="bank"
					name="Avisos del banco"
					onPress={() => router.push(free ? "/plus" : enabled ? "/banks" : "/bank-access")}
				>
					<View className="flex-row items-center gap-1">
						{free ? (
							<Pill tone="new">Plus</Pill>
						) : enabled ? (
							<RowValue tone="muted">Activo</RowValue>
						) : null}
						<Chevron />
					</View>
				</GroupRow>
			</Group>
		</>
	);
}
