// Ajustes › Automático: «Avisos del banco», only where the phone can read them (Android). Noting
// them is Quipu Plus: without it, the row opens Plus. «Activo» only if a notice can reach the person.
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { router, useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Chevron, Eyebrow, Group, GroupRow, Pill, RowValue } from "@/lib/ui";
import { DETECTS, getBanks } from "../../../modules/quipu-detection";
import { canNotify } from "./banks-screen";
import { useAccess } from "./use-access";

export function BankNoticesSection() {
	if (!DETECTS) return null;
	return <BankNotices />;
}

function BankNotices() {
	const { enabled, checks } = useAccess();
	const focused = useIsFocused();
	const [ready, setReady] = useState(false);
	const plus = useQuery(api.plus.status);
	const free = plus === null;
	// Read again on coming back from «Tus bancos» or from Android's settings.
	useEffect(() => {
		if (!focused) return;
		void Promise.all([getBanks(), canNotify()]).then(([banks, can]) =>
			setReady(can && banks.some((bank) => bank.installed && bank.chosen)),
		);
	}, [focused, checks]);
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
						) : enabled && ready ? (
							<RowValue tone="muted">Activo</RowValue>
						) : null}
						<Chevron />
					</View>
				</GroupRow>
			</Group>
		</>
	);
}
