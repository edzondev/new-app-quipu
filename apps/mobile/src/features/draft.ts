import type { Envelope } from "@quipu/backend/shared/budget";
import { interpret, readAmount } from "./interpret";

export type Draft = { raw: string; concept: string; envelope: Envelope };
export function draftFrom(phrase: string) {
	const parsed = interpret(phrase);
	if ("error" in parsed) return parsed;
	return {
		raw: parsed.amountCents === null ? "" : (parsed.amountCents / 100).toFixed(2),
		concept: parsed.concept.replace(/^./, (letter) => letter.toUpperCase()),
		envelope: parsed.envelope,
	};
}

export function expenseArgs(draft: Draft) {
	const amount = readAmount(draft.raw);
	if ("error" in amount) return amount;
	if (!amount.amountCents) return { error: "Revisa el monto." };
	if (draft.envelope === "savings") return { error: "Para un gasto elige Necesidades o Gustos." };
	return {
		space: "personal",
		amountCents: amount.amountCents,
		envelope: draft.envelope,
		note: draft.concept.trim() || undefined,
	} as const;
}
