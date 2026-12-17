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
