import { router } from "expo-router";
import { EmptyState } from "@/components/ui/empty-state";
import type { Space } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";

/** The list has no rows: none yet, or none of the chosen kind (`filtered`). */
export function MovementsEmpty({
	space,
	filtered,
	onClearFilter,
}: {
	space: Space;
	filtered: boolean;
	onClearFilter: () => void;
}) {
	const { readOnly } = useSpace();

	if (filtered) {
		return (
			<EmptyState
				testID="movements-empty"
				title="No hay movimientos con este filtro."
				line="Prueba con Todos o con el otro tipo."
				action={{
					label: "Limpiar filtros",
					variant: "ink",
					testID: "movements-empty-clear",
					onPress: onClearFilter,
				}}
			/>
		);
	}
	return (
		<EmptyState
			testID="movements-empty"
			title="Aún no registras movimientos."
			line="Anótalo con la voz o escríbelo."
			action={
				readOnly
					? undefined
					: {
							label: "Registrar gasto",
							testID: "movements-empty-register",
							onPress: () => router.push({ pathname: "/register", params: { space } }),
						}
			}
		/>
	);
}
