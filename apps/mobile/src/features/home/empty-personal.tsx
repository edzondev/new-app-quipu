import { router } from "expo-router";
import { EmptyState } from "@/components/ui/empty-state";

/** J8: someone who joined Nuestro espacio without Primeros pasos has no Personal yet. */
export function EmptyPersonal() {
	return (
		<EmptyState
			title="Arma tu plan personal cuando quieras."
			line="Son 4 pasos. Lo que pongas aquí es solo tuyo."
			action={{ label: "Armar mi plan", onPress: () => router.push("/onboarding") }}
		/>
	);
}
