import {
	type Envelope,
	hasTooManyDecimals,
	MAX_MOVEMENT_CENTS,
	NOTE_MAX_LENGTH,
	parseCents,
	TOO_MANY_DECIMALS,
} from "@quipu/backend/shared/budget";

const invalid = "Revisa el monto.";
export function readAmount(value: string): { amountCents: number } | { error: string } {
	// parseCents also accepts thousands separators. Here a comma always starts cents.
	const raw = value.trim().replace(",", ".");
	if (hasTooManyDecimals(raw)) return { error: TOO_MANY_DECIMALS };
	const cents = raw.includes(",") ? null : parseCents(raw);
	if (cents === null || cents > MAX_MOVEMENT_CENTS) return { error: invalid };
	return { amountCents: cents };
}

const numbers = new Map<string, number>();
function series(words: string, start: number, step = 1) {
	words.split(" ").forEach((word, i) => numbers.set(word, start + i * step));
}
series(
	"cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve",
	0,
);
series("treinta cuarenta cincuenta sesenta setenta ochenta noventa", 30, 10);
series(
	"ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos",
	100,
	100,
);
numbers.set("cien", 100);
numbers.set("un", 1);
numbers.set("veintiun", 21);

function spokenNumber(words: string[], start: number) {
	let end = start;
	function group() {
		const hundreds = numbers.get(words[end]) ?? 0;
		let total = 0;
		if (hundreds >= 100) {
			total = hundreds;
			end++;
		}
		const tens = numbers.get(words[end]);
		if (tens !== undefined && tens < 100) {
			total += tens;
			end++;
			const units = numbers.get(words[end + 1]);
			if (tens >= 30 && words[end] === "y" && units && units < 10) {
				total += units;
				end += 2;
			}
		}
		return total;
	}
	let value = group();
	if (words[end] === "millon" || words[end] === "millones") {
		end++;
		value = (value || 1) * 1_000_000 + group();
	}
	if (words[end] === "mil") {
		end++;
		value = (value || 1) * 1000 + group();
	}
	return { value, end };
}

function normalize(text: string) {
	return text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "");
}

export function findAmount(phrase: string) {
	const digits = /[.,]?\d+(?:[.,]\d+)*/.exec(phrase);
	const tokens = Array.from(phrase.matchAll(/[a-záéíóúüñ]+/gi));
	const words = tokens.map((t) => normalize(t[0]));
	let start = digits?.index;
	let raw = digits?.[0];
	let end = (start ?? 0) + (raw?.length ?? 0);
	if (!digits) {
		const i = words.findIndex(
			(w, i) =>
				w === "mil" ||
				w === "millon" ||
				w === "millones" ||
				(numbers.has(w) && (w !== "un" || ["millon", "sol", "mil"].includes(words[i + 1]))),
		);
		if (i < 0) return null;
		const whole = spokenNumber(words, i);
		start = tokens[i].index;
		raw = String(whole.value);
		let last = whole.end;
		if (words[last] === "coma" || words[last] === "punto") {
			const fraction = spokenNumber(words, last + 1);
			if (fraction.end > last + 1) {
				raw += "." + fraction.value;
				last = fraction.end;
				// Android can transcribe the decimal part digit by digit ("cero cinco").
				while ((numbers.get(words[last]) ?? 10) < 10) {
					raw += numbers.get(words[last]);
					last++;
				}
			}
		}
		const token = tokens[last - 1];
		end = token.index + token[0].length;
	}
	if (start === undefined || !raw) return null;
	const before = phrase.slice(0, start);
	const prefix = before.match(/(?:s\s*\/\.?\s*)$/i)?.[0] ?? "";
	start -= prefix.length;
	end += phrase.slice(end).match(/^\s*(?:de\s+)?sol(?:es)?\b/i)?.[0].length ?? 0;
	return { start, end, raw };
}

export type Expense = {
	amountCents: number | null;
	concept: string;
	envelope: Envelope;
};
export function interpret(phrase: string): Expense | { error: string } {
	let rest = phrase.trim();
	let amountCents = null;
	const amount = findAmount(rest);
	if (amount) {
		const before = rest.slice(0, amount.start);
		if (/(?:[-−–]|\bmenos)\s*$/i.test(before)) return { error: invalid };
		const result = readAmount(amount.raw);
		if ("error" in result) return result;
		amountCents = result.amountCents;
		rest = before + " " + rest.slice(amount.end);
		if (findAmount(rest)) return { error: invalid };
	}
	const explicit = rest.match(/\b(necesidades|gustos|ahorro)\b/i)?.[1]?.toLowerCase();
	const description = rest
		.replace(/\b(?:en |de )?(?:(?:el )?sobre )?(?:necesidades|gustos|ahorro)\b/gi, " ")
		.replace(/\s+/g, " ")
		.trim()
		.replace(/^(?:(?:gast[eé]|pagu[eé]|en|por|de)\s+)+/i, "")
		.replace(/[.,!?]+$/, "")
		.trim();
	const concept = description.slice(0, NOTE_MAX_LENGTH);
	const wants = /\b(amigos|cine|tambo|gustito|bar|helado|diversion|pizza)\b/.test(
		normalize(description),
	);
	const envelope =
		explicit === "ahorro"
			? "savings"
			: explicit === "gustos" || (!explicit && wants)
				? "wants"
				: "needs";
	return { amountCents, concept, envelope };
}
