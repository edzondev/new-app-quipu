import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { BanksStep } from "./banks-step";
import { PermissionStep } from "./permission-step";
import { DetectionStatusStep } from "./status-step";
import type { DetectionSetup } from "./use-detection-setup";

const CONSENT_LINES = [
	"Cuando tu banco te avisa de un gasto, Quipu lo prepara por ti.",
	"Solo lee las apps que tú elijas. Nada más.",
	"Nada se guarda sin que lo confirmes.",
];

const BLOCKED_STEPS = [
	"Android te muestra una lista.",
	"Busca Quipu y actívalo.",
	"Si Android avisa, es un mensaje genérico. Quipu solo lee los bancos que elegiste.",
];

/** The step of the setup that shows now. Without banks the phone has nothing to detect. */
export function DetectionContent({ setup }: { setup: DetectionSetup }) {
	if (!setup.ready) return null;

	if (setup.banks.length === 0) {
		return (
			<View>
				<Text className="text-2xl font-semibold text-foreground">Detección de gastos</Text>
				<Text className="mt-4 text-[15px] text-foreground">
					La detección de gastos está en la app de Android.
				</Text>
				<View className="mt-6">
					<Button label="Cerrar" onPress={() => router.back()} />
				</View>
			</View>
		);
	}

	switch (setup.step) {
		case "banks":
			return (
				<BanksStep
					banks={setup.banks}
					selected={setup.selected}
					onToggle={setup.toggleBank}
					onContinue={() => void setup.continueBanks()}
					onBack={() => setup.setStep("home")}
				/>
			);
		case "consent":
			return (
				<PermissionStep
					title="Anota tus gastos sin escribirlos"
					lines={CONSENT_LINES}
					primary={{ label: "Aceptar e ir a Ajustes", onPress: () => void setup.accept() }}
					secondary={{ label: "Ahora no", onPress: () => setup.setStep("home") }}
				/>
			);
		case "blocked":
			return (
				<PermissionStep
					title="Quipu no puede leer los avisos de tu banco"
					lines={BLOCKED_STEPS}
					primary={{ label: "Abrir Ajustes del teléfono", onPress: setup.openSettings }}
					secondary={{ label: "Seguir registrando a mano", onPress: () => router.back() }}
				/>
			);
		case "home":
			return (
				<DetectionStatusStep
					banks={setup.banks}
					access={setup.access}
					notifications={setup.notifications}
					paused={setup.paused}
					onChooseBanks={() => setup.setStep("banks")}
					onChangePaused={() => setup.setPickerOpen(true)}
					onClose={() => router.back()}
				/>
			);
	}
}
