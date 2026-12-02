import { rowLabel } from "@quipu/backend/shared/activity";
import { ENVELOPE_LABELS } from "@quipu/backend/shared/budget";
import { Text, View } from "react-native";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import type { Row } from "@/features/movements/movement-rows";
import { type MovementKind, NOUNS } from "./register";

/** D4: confirms in the same sheet. Deleting is the form's job: this only shows its state and its error. */
export function DeleteFlow({
	row,
	kind,
	pending,
	error,
	onCancel,
	onConfirm,
}: {
	row: Row;
	kind: MovementKind;
	pending: boolean;
	error: string | null;
	onCancel: () => void;
	onConfirm: () => void;
}) {
	return (
		<View>
			<Text className="text-[28px] leading-8 font-semibold text-foreground">
				{`¿Eliminar este ${NOUNS[kind]}?`}
			</Text>
			<Text className="mt-2 text-sm leading-5 text-muted-foreground">
				{rowLabel(row.note ?? undefined, row.amountCents)}
			</Text>
			{row.kind !== "income" && row.envelope ? (
				<Text className="text-sm leading-5 text-muted-foreground">
					El monto vuelve a {ENVELOPE_LABELS[row.envelope]}.
				</Text>
			) : null}
			<FieldError className="mt-3">{error}</FieldError>
			<View className="mt-6 gap-2">
				<Button
					label="Eliminar"
					variant="warning"
					loading={pending}
					testID="confirm-delete"
					onPress={onConfirm}
				/>
				<Button
					label="Cancelar"
					variant="secondary"
					disabled={pending}
					testID="confirm-cancel"
					onPress={onCancel}
				/>
			</View>
		</View>
	);
}
