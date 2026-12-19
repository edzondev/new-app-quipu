// What can be saved of what the AI read. Apart from the sheets so Vitest can run it.
import type { api } from "@quipu/backend/convex/_generated/api";
import type { FunctionArgs, FunctionReturnType } from "convex/server";

/** A movement read from a phrase. `amountCents: null` is an amount the phrase does not say. */
export type Movement = Extract<
	FunctionReturnType<typeof api.interpreter.interpret>,
	{ kind: "movements" }
>["movements"][number];
export type Spend = Extract<Movement, { kind: "spend" }>;
export type NewMovement = FunctionArgs<typeof api.transactions.addMovements>["movements"][number];

function toNew(movement: Movement, amountCents: number): NewMovement {
	const note = movement.note;
	if (movement.kind === "income") {
		// «Para este ciclo» is this cycle also in its last days, when Convex would keep it for the next
		// one. An extra goes whole to Ahorro.
		const extra = movement.extra ? { type: movement.extra, toSavings: true } : undefined;
		return { kind: "income", amountCents, note, extra, forNextCycle: false };
	}
	if (movement.envelope === "savings") return { kind: "saving", amountCents, note };
	return { kind: "expense", amountCents, note, envelope: movement.envelope };
}

/** The movements as Convex saves them or, if one has no amount, why none of them can be saved. */
export function readyToSave(
	movements: Movement[],
): { movements: NewMovement[] } | { error: string } {
	const ready: NewMovement[] = [];
	for (const movement of movements) {
		if (!movement.amountCents) {
			return { error: movement.note ? `Falta el monto de ${movement.note}.` : "Falta un monto." };
		}
		ready.push(toNew(movement, movement.amountCents));
	}
	return { movements: ready };
}

/** Escribir only takes spends, and only with all their amounts: why this line cannot be saved, or "". */
export function problemOf(movements: Movement[]): string {
	if (movements.some((movement) => movement.kind === "income"))
		return "Aquí solo anotas gastos. El ingreso anótalo con Hablar.";
	const read = readyToSave(movements);
	return "error" in read ? read.error : "";
}
