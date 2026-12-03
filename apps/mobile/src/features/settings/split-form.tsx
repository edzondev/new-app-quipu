import { formatCents, sumAmounts, wholeSoles } from "@quipu/backend/shared/budget";
import { isValidSplit, type Split } from "@quipu/backend/shared/plan";
import { getSplitPreview } from "@quipu/backend/shared/preview";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { SheetHeader } from "@/components/ui/sheet-header";
import { SplitFields } from "@/features/cycle/split-fields";
import type { Home } from "@/features/home/today-spend";
import type { Space } from "@/features/household/space";

// The sheet unmounts its content when it closes: each opening starts from the saved split.
export function SplitForm({
	home,
	space,
	saving,
	error,
	onSave,
	onClose,
}: {
	home: Home;
	/** Nuestro espacio speaks to both: «les queda». */
	space: Space;
	saving: boolean;
	error: string | null;
	onSave: (split: Split) => void;
	onClose: () => void;
}) {
	const [split, setSplit] = useState<Split>(home.split);
	// The same function the server runs, so what is promised here is what Inicio shows after saving.
	const preview = isValidSplit(split)
		? getSplitPreview({
				envelopes: home,
				reserved: home.reserved,
				split,
				spentTodayCents: home.spentTodayCents,
				daysLeft: home.daysLeft,
			})
		: null;

	return (
		<View>
			<SheetHeader
				title="Editar reparto"
				sub={`Ingreso a repartir: S/ ${wholeSoles(sumAmounts(home))}`}
				onClose={onClose}
			/>
			<SplitFields split={split} amounts={preview?.envelopes ?? home} onChange={setSplit} />
			{preview ? (
				<Text className="mt-4 text-sm text-foreground">
					Con este reparto, {space === "household" ? "les" : "te"} queda hoy{" "}
					<Text className="font-mono font-semibold">S/ {formatCents(preview.leftCents)}</Text>.
				</Text>
			) : (
				<View className="mt-2.5">
					<FieldError>Los tres sobres tienen que sumar 100%.</FieldError>
				</View>
			)}
			<Text className="mt-2 text-[13px] text-muted-foreground">
				Aplica desde hoy. Lo ya gastado no cambia.
			</Text>
			<View className="mt-[18px] mb-2">
				<Button
					label="Guardar reparto"
					variant="ink"
					disabled={!preview}
					loading={saving}
					onPress={() => onSave(split)}
				/>
				<FieldError>{error}</FieldError>
			</View>
		</View>
	);
}
