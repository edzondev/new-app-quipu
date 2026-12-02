import { EmptyState } from "@/components/ui/empty-state";
import type { Space } from "@/features/household/space";

export function EmptyHistory({ hidden, space }: { hidden: number; space: Space }) {
	if (hidden > 0) {
		return (
			<EmptyState testID="progress-empty" title="Aún no hay ciclos con actividad para mostrar." />
		);
	}

	return (
		<EmptyState
			testID="progress-empty"
			title="Aún no cierras un ciclo."
			line={
				space === "household"
					? "El historial del espacio aparecerá aquí."
					: "Tu historial aparecerá aquí."
			}
		/>
	);
}
