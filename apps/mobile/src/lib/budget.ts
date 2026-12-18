export type Envelope = "needs" | "wants" | "savings";

export const ENVELOPES: Envelope[] = ["needs", "wants", "savings"];

export const ENVELOPE_LABELS: Record<Envelope, string> = {
	needs: "Necesidades",
	wants: "Gustos",
	savings: "Ahorro",
};

/** A pocket's colored dot. Whole class names, so Uniwind sees them. */
export const ENVELOPE_DOT: Record<Envelope, string> = {
	needs: "size-2 rounded-full bg-envelope-needs",
	wants: "size-2 rounded-full bg-envelope-wants",
	savings: "size-2 rounded-full bg-envelope-savings",
};

/** Where Convex keeps each pocket's amount. */
export const ENVELOPE_CENTS: Record<Envelope, "needsCents" | "wantsCents" | "savingsCents"> = {
	needs: "needsCents",
	wants: "wantsCents",
	savings: "savingsCents",
};
