export const AMOUNT_KEYS = {
	needs: "needsCents",
	wants: "wantsCents",
	savings: "savingsCents",
} as const;

export const ENVELOPE_LABELS = {
	needs: "Necesidades",
	wants: "Gustos",
	savings: "Ahorro",
};

export const NOTE_MAX_LENGTH = 40;

export const TOO_MANY_DECIMALS = "El monto admite como máximo 2 decimales.";

/** Splits a typed amount into whole and fraction digits, or null when it is not a plain number. */
function splitAmount(raw: string): { whole: string; fraction: string } | null {
	// A trailing comma with 1–2 digits is the decimal mark ("12,50"). Any other comma groups thousands.
	const text = raw.trim();
	const decimalComma = !text.includes(".") && /,\d{1,2}$/.test(text);
	const normalized = decimalComma
		? text.replace(/,(\d{1,2})$/, ".$1").replace(/,/g, "")
		: text.replace(/,/g, "");
	const match = /^(\d*)(?:\.(\d*))?$/.exec(normalized);
	if (!match || (match[1] === "" && !match[2])) return null;
	return { whole: match[1] || "0", fraction: match[2] ?? "" };
}

/** A typed amount in whole cents, or null when it is empty, not a number or has more than 2 decimals. */
export function parseCents(raw: string): number | null {
	const parts = splitAmount(raw);
	if (!parts || parts.fraction.length > 2) return null;
	return Number(parts.whole + parts.fraction.padEnd(2, "0"));
}

/** True for a number with 3 or more decimals ("12.345"): it is never rounded, it is rejected. */
export function hasTooManyDecimals(raw: string): boolean {
	return (splitAmount(raw)?.fraction.length ?? 0) > 2;
}

/** Cents of a typed amount; 0 when it is invalid, so every `toCents(x) > 0` check rejects it. */
export function toCents(raw: string): number {
	return parseCents(raw) ?? 0;
}
