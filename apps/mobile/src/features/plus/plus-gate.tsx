import { getLimaDate } from "@quipu/backend/shared/format";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "@/lib/icons";
import { MONTH_NAMES } from "@/lib/months";
import { Button, Heading, Lead, SheetActions, TextButton } from "@/lib/ui";

/** What Quipu Gratis does not do, or not again this month. The server said it; this says why. */
export type Gate = "questions" | "rules" | "bank";

function copyOf(gate: Gate) {
	if (gate === "rules")
		return {
			title: "Ya tienes 2 reglas",
			lead: "Con Quipu Plus guardas todas las reglas que quieras.",
		};
	if (gate === "bank")
		return {
			title: "Esto es de Quipu Plus",
			lead: "Con Plus, los avisos de tu banco se anotan con un toque.",
		};
	const nextMonth = MONTH_NAMES[Number(getLimaDate().split("-")[1]) % 12];
	return {
		title: "Ya usaste tus 3 preguntas del mes",
		lead: `Vuelven el 1 de ${nextMonth}. Con Quipu Plus pregunta cuanto quieras.`,
	};
}

/** `head`: what was said, or the bank's notice. */
export function PlusGateSheet({
	gate,
	head,
	onClose,
}: {
	gate: Gate;
	head: ReactNode;
	onClose: () => void;
}) {
	const { title, lead } = copyOf(gate);
	return (
		<View className="flex-1">
			{head}
			<View className="mt-3 mb-4 size-[76px] items-center justify-center self-center rounded-full bg-primary-soft">
				<Icon name="spark" size={30} colorClassName="accent-primary-strong" />
			</View>
			<Heading center>{title}</Heading>
			<Lead center>{lead}</Lead>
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
