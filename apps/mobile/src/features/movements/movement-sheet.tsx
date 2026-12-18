// Editing a movement, from Inicio or Movimientos.
import { useState } from "react";
import { View } from "react-native";
import { readAmount } from "@/lib/amount";
import { deleteMovement, editMovement, type Kind, useDemo } from "@/lib/demo";
import {
	AmountInput,
	Button,
	ConceptInput,
	EnvelopePicker,
	Eyebrow,
	Heading,
	Help,
	Lead,
	money,
	Pill,
	SheetActions,
	TextButton,
} from "@/lib/ui";

/** Amount, concept and envelope of a movement. «Eliminar» asks first, then leaves a «Deshacer». */
export function MovementSheet({ id, onClose }: { id: number; onClose: () => void }) {
	const movement = useDemo().movements.find((m) => m.id === id);
	const [confirming, setConfirming] = useState(false);
	const [amount, setAmount] = useState(movement ? (movement.cents / 100).toFixed(2) : "");
	const [concept, setConcept] = useState(movement?.concept ?? "");
	const [kind, setKind] = useState<Kind>(movement?.kind ?? "needs");
	const [error, setError] = useState("");
	if (!movement) return null;
	if (confirming) return <MovementDelete id={id} onClose={onClose} />;
	return (
		<View className="flex-1">
			<View className="mb-1.5 flex-row items-center gap-2">
				<Eyebrow>{kind === "income" || kind === "extra" ? "Ingreso" : "Gasto"}</Eyebrow>
				{movement.pending ? <Pill label="Pendiente" /> : null}
			</View>
			<AmountInput
				value={amount}
				onChangeText={(text) => {
					setAmount(text);
					setError("");
				}}
			/>
			{error ? <Help warn>{error}</Help> : null}
			<ConceptInput value={concept} onChangeText={setConcept} />
			{kind === "income" || kind === "extra" ? null : (
				<EnvelopePicker value={kind} onChange={setKind} />
			)}
			<SheetActions>
				<Button
					label="Guardar"
					onPress={() => {
						const read = readAmount(amount);
						if ("error" in read) {
							setError(read.error);
							return;
						}
						editMovement(id, { concept: concept.trim() || "Gasto", kind, cents: read.cents });
						onClose();
					}}
				/>
				<TextButton label="Eliminar" tone="warning" onPress={() => setConfirming(true)} />
			</SheetActions>
		</View>
	);
}

/** Asks before deleting. «Eliminar» deletes it and leaves a «Deshacer»; «Cancelar» keeps it. */
export function MovementDelete({ id, onClose }: { id: number; onClose: () => void }) {
	const movement = useDemo().movements.find((m) => m.id === id);
	if (!movement) return null;
	return (
		<View>
			<Heading>¿Eliminar este movimiento?</Heading>
			<Lead>
				{movement.concept} · {money(movement.cents)}
			</Lead>
			<SheetActions>
				<Button
					label="Eliminar"
					variant="warning"
					onPress={() => {
						onClose();
						deleteMovement(id);
					}}
				/>
				<TextButton label="Cancelar" onPress={onClose} />
			</SheetActions>
		</View>
	);
}
