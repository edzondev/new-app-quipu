// What a saved movement says in a list, and how it comes back after deleting it. Apart from the
// screens so Vitest can run it.
import type { api } from "@quipu/backend/convex/_generated/api";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { ENVELOPE_LABELS } from "@/lib/budget";

export type ListRow = FunctionReturnType<typeof api.transactions.list>["rows"][number];
type NewMovement = FunctionArgs<typeof api.transactions.addMovements>["movements"][number];

const KIND_NAMES: Record<ListRow["kind"], string> = {
	expense: "Gasto",
	saving: "Ahorro",
	income: "Ingreso",
};

const MONTH_NAMES =
	"enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre".split(
		" ",
	);

/** Its concept or, without one, what kind of movement it is. */
export function conceptOf(row: ListRow): string {
	return row.note ?? KIND_NAMES[row.kind];
}

/** The line under the concept: the envelope or, for an income, what it is for. */
export function labelOf(row: ListRow): string {
	if (row.envelope) return ENVELOPE_LABELS[row.envelope];
	if (row.extra) return "Ingreso extra";
	if (row.startsOn) return `Ingreso · Para ${MONTH_NAMES[Number(row.startsOn.split("-")[1]) - 1]}`;
	return "Ingreso";
}

/** A deleted movement as `addMovements` saves it again: same day, goal and allocation. */
export function toRestore(row: ListRow): NewMovement {
	const common = { amountCents: row.amountCents, note: row.note ?? undefined, date: row.date };
	if (row.envelope === "savings")
		return { ...common, kind: "saving", goalId: row.goalId ?? undefined };
	if (row.envelope) return { ...common, kind: "expense", envelope: row.envelope };
	return {
		...common,
		kind: "income",
		extra: row.extraType ? { type: row.extraType, toSavings: row.toSavings } : undefined,
		forNextCycle: row.startsOn !== null,
		allocation: row.allocation ?? undefined,
	};
}
