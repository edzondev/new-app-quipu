// Whole part: plain digits, or digits with commas only in groups of three ("1,500").
// Decimal mark: a dot with any digits, or a final comma with 1–2 digits ("12,50", "1,500,50").
const AMOUNT = /^(\d*|\d{1,3}(?:,\d{3})+)(?:\.(\d*)|,(\d{1,2}))?$/;

/** Splits a typed amount into whole and fraction digits, or null when it is not a plain number. */
function splitAmount(raw: string): { whole: string; fraction: string } | null {
	const match = AMOUNT.exec(raw.trim());
	if (!match) return null;
	const whole = (match[1] ?? "").replace(/,/g, "");
	const fraction = match[2] ?? match[3] ?? "";
	if (whole === "" && fraction === "") return null;
	return { whole: whole || "0", fraction };
}

/** A typed amount in whole cents, or null when it is empty, not a number, has more than 2 decimals or is too large. */
export function parseCents(raw: string): number | null {
	const parts = splitAmount(raw);
	if (!parts || parts.fraction.length > 2) return null;
	const cents = Number(parts.whole + parts.fraction.padEnd(2, "0"));
	return Number.isSafeInteger(cents) ? cents : null;
}

/** The amount field's check: a message when it is empty or not an amount. */
export function checkAmount({ value }: { value: string }) {
	if (!value.trim()) return "Escribe un monto.";
	return parseCents(value) ? undefined : "Revisa el monto.";
}
