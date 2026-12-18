import * as z from "zod/mini";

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

/** The amount field of Corregir and Ahorros: empty, not an amount or 0 is refused. */
export const amountSchema = z.string().check(
	z.trim(),
	z.minLength(1, { error: "Escribe un monto.", abort: true }),
	z.refine((value) => Boolean(parseCents(value)), "Revisa el monto."),
);

/** A typed amount in cents, or the message to show in amber under its field. */
export function readAmount(raw: string): { cents: number } | { error: string } {
	const checked = amountSchema.safeParse(raw);
	if (!checked.success) return { error: checked.error.issues[0]?.message ?? "Revisa el monto." };
	const cents = parseCents(checked.data);
	return cents ? { cents } : { error: "Revisa el monto." };
}

/** Cents as they are typed in an amount field: 1250 → "12.50". Empty without an amount. */
export function amountText(cents: number | null): string {
	return cents === null ? "" : (cents / 100).toFixed(2);
}
