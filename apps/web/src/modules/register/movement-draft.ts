import type { api } from "@quipu/backend/convex/_generated/api";

import type { FunctionReturnType } from "convex/server";

export type Kind = "expense" | "income";

export type Movement = FunctionReturnType<typeof api.transactions.list>["rows"][number];

export type Draft = {
	kind: Kind;
	amount: string;
	id?: Movement["id"];
	date?: string;
	note?: string;
	envelope?: "needs" | "wants";
};

export type SavingDraft = { kind: "saving"; row: Movement };

export function editDraft(row: Movement): Draft | SavingDraft {
	if (row.kind === "saving") return { kind: row.kind, row };
	return {
		kind: row.kind,
		amount: (row.amountCents / 100).toFixed(2),
		id: row.id,
		date: row.date,
		note: row.note ?? "",
		envelope: row.envelope === "wants" ? "wants" : "needs",
	};
}
