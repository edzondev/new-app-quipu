// Turns what the user said or typed into movements. Pure TypeScript: no AI and no network.
import type { Envelope } from "@/lib/budget";

export type ExtraType = "gratification" | "bonus" | "repayment" | "other";

/** A spend from Necesidades or Gustos, or a saving when the pocket is Ahorro. */
export type Spend = { kind: "spend"; pocket: Envelope; amountCents: number | null; note: string };
/** `extra: null` is income «Para este ciclo». */
export type Income = {
	kind: "income";
	extra: ExtraType | null;
	amountCents: number | null;
	note: string;
};
export type Movement = Spend | Income;

const NOTE_MAX = 40;

type Token = { text: string; norm: string };
type Part =
	| { type: "amount"; cents: number }
	| { type: "word"; token: Token }
	| { type: "sep"; token: Token };

/** A set from words separated by spaces. */
const words = (list: string) => new Set(list.split(" "));

/** Values by position: in "un uno|dos", «un» and «uno» are `first` and «dos» is `first + step`. */
function valued(list: string, first: number, step: number) {
	return new Map(
		list
			.split("|")
			.flatMap((names, index) =>
				names.split(" ").map((name): [string, number] => [name, first + index * step]),
			),
	);
}

/** Right after a whole number, they make it céntimos: «50 céntimos». */
const CENTS_WORDS = words("centimo centimos centavo centavos");
const CURRENCY = new Set([...words("s/ s/. sol soles luca lucas"), ...CENTS_WORDS]);
const SEPARATORS = words(", ; . ! ? : y e luego despues tambien ademas mas aparte");
/** After an amount, these words say that what follows belongs to it: «8 de pasaje». */
const PREPOSITIONS = words("de del en para por al");
const EDGE_WORDS = new Set([
	...PREPOSITIONS,
	...words("me mi mis el la los las un una unos unas a con y e que lo le se hoy"),
]);
/** After a pause, these start a detail of the movement before, not a new one: «, con yape». */
const QUALIFIERS = new Set([...PREPOSITIONS, "con"]);
/** Words that only close the phrase: «taxi 12 y ya», «taxi 12, gracias». */
const FILLERS = words("ya nomas nada eso es esta seria todo listo gracias bueno ok");
/** Pronouns that go with a verb: «lo» in «lo pagué». */
const CLITICS = words("me te se lo la le los las les nos");
/** How it was paid: «pagué con yape» says how, not what. */
const PAYMENT = words("yape plin tarjeta efectivo credito debito transferencia");

const SMALL = valued(
	"cero|un uno una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|veintiun veintiuno veintiuna|veintidos|veintitres|veinticuatro|veinticinco|veintiseis|veintisiete|veintiocho|veintinueve",
	0,
	1,
);
const TENS = valued("treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa", 30, 10);
const HUNDREDS = valued(
	"cien ciento|doscientos doscientas|trescientos trescientas|cuatrocientos cuatrocientas|quinientos quinientas|seiscientos seiscientas|setecientos setecientas|ochocientos ochocientas|novecientos novecientas",
	100,
	100,
);
const MILLION = words("millon millones");
/** «un» and «una» are articles unless a bigger number or a currency follows: «un taxi» vs «un sol». */
const ARTICLES = words("un una");

const SAVING_WORDS = words("ahorre ahorrado guarde separe");
const INCOME_WORDS = words(
	"pagaron pagan cobre recibi depositaron sueldo salario quincena bono gratificacion grati aguinaldo devolvieron devolucion ingreso ingresaron gane yapearon plinearon transfirieron cachuelo utilidades",
);
const EXPENSE_WORDS = words("gaste pague compre yapee plinee");
/** The words that say the type of a movement: «cine» or «viaje» only say its envelope. */
const TYPE_WORDS = new Set([...SAVING_WORDS, ...INCOME_WORDS, ...EXPENSE_WORDS]);
/** Verbs that only say what kind of movement it is. They never stay in the concept. */
const VERBS = new Set([
	...SAVING_WORDS,
	...EXPENSE_WORDS,
	...words(
		"pagaron pagan cobre recibi depositaron devolvieron dieron ingresaron gane yapearon plinearon transfirieron",
	),
]);
const EXTRA_WORDS = new Map<string, ExtraType>([
	["bono", "bonus"],
	["gratificacion", "gratification"],
	["grati", "gratification"],
	["aguinaldo", "gratification"],
	["devolvieron", "repayment"],
	["devolucion", "repayment"],
	["cachuelo", "other"],
	["extra", "other"],
	["utilidades", "other"],
]);
/** «necesidades», «gustos» or «ahorro» said out loud choose the pocket and leave the concept. */
const POCKET_WORDS = new Map<string, Envelope>([
	["necesidad", "needs"],
	["necesidades", "needs"],
	["gusto", "wants"],
	["gustos", "wants"],
	["ahorro", "savings"],
	["ahorros", "savings"],
]);
const WANTS_WORDS = words(
	"cine cafe cafecito starbucks tambo oxxo chela chelas cerveza cervezas trago tragos delivery rappi pizza hamburguesa brasa chifa helado postre dulces golosinas snack ropa zapatillas polo netflix spotify juego juegos fiesta bar discoteca regalo salida viaje concierto",
);
const NEEDS_WORDS = words(
	"menu almuerzo desayuno cena comida taxi pasaje pasajes combi bus micro metro colectivo uber gasolina luz agua gas internet celular telefono alquiler renta mercado super supermercado verduras pan farmacia medicina medicinas pastillas doctor colegio pension universidad recibo utiles limpieza lavanderia",
);

function normalize(text: string): string {
	return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function tokenize(text: string): Token[] {
	// «.50» is an amount too, but only at the start or after a space: in «taxi,5» the comma is a pause.
	const matches =
		text.match(/s\/\.?|\d+(?:[.,]\d+)*|(?:^|\s)[.,]\d{1,2}(?!\d)|\p{L}+|[,;.!?:]/giu) ?? [];
	return matches.map((match) => ({ text: match.trim(), norm: normalize(match.trim()) }));
}

const isDigits = (norm: string) => /^[.,]?\d/.test(norm);
const isPlainInteger = (norm: string) => /^\d+$/.test(norm);
const isBig = (norm: string) => norm === "mil" || MILLION.has(norm);
/** «un taxi» is an article; «un sol» and «un mil» are numbers. */
const isArticle = (norm: string, after: string) =>
	ARTICLES.has(norm) && !isBig(after) && !CURRENCY.has(after);

/** «12.50», «12,50», «1,500», «1.500» and «1.500,50» in cents. The last group is decimals only with 1–2 digits. */
function digitsToCents(raw: string): number | null {
	const groups = raw.split(/[.,]/);
	const last = groups.at(-1) ?? "";
	const decimals = groups.length > 1 && last.length <= 2 ? (groups.pop() ?? "") : "";
	const [head = "", ...thousands] = groups;
	if (thousands.some((group) => group.length !== 3)) return null;
	const cents = Number(head + thousands.join("")) * 100 + Number(decimals.padEnd(2, "0"));
	return Number.isSafeInteger(cents) ? cents : null;
}

type Read = { cents: number; next: number; decimals: boolean };

/** Reads a number that starts at `start`: digits, words («dos mil quinientos») or both («2 mil»). */
function readNumber(tokens: Token[], start: number): Read | null {
	const first = tokens[start]?.norm ?? "";
	const following = tokens[start + 1]?.norm ?? "";
	if (isDigits(first) && !(isPlainInteger(first) && isBig(following))) {
		const cents = digitsToCents(first);
		if (cents === null) return null;
		// «1,5 mil» and «2.5 millones» are one amount.
		const times = following === "mil" ? 1_000 : MILLION.has(following) ? 1_000_000 : 1;
		if (times === 1) return { cents, next: start + 1, decimals: /[.,]\d{1,2}$/.test(first) };
		const total = cents * times;
		return Number.isSafeInteger(total) ? { cents: total, next: start + 2, decimals: false } : null;
	}

	let total = 0;
	let current = 0;
	let seenThousand = false;
	let seenMillion = false;
	let index = start;
	while (index < tokens.length) {
		const word = tokens[index]?.norm ?? "";
		const after = tokens[index + 1]?.norm ?? "";
		const hundred = HUNDREDS.get(word);
		const ten = TENS.get(word);
		const small = SMALL.get(word);
		// «2 mil» and «2 mil 500».
		const digitsHere = index === start || ((seenThousand || seenMillion) && Number(word) < 1000);
		if (isPlainInteger(word) && current === 0 && digitsHere) {
			current = Number(word);
		} else if (hundred !== undefined && current === 0) {
			current = hundred;
		} else if (ten !== undefined && current % 100 === 0) {
			current += ten;
			// «treinta y cinco».
			const unit = SMALL.get(tokens[index + 2]?.norm ?? "") ?? 0;
			if (after === "y" && unit >= 1 && unit <= 9) {
				current += unit;
				index += 2;
			}
		} else if (small !== undefined && current % 100 === 0 && !isArticle(word, after)) {
			current += small;
		} else if (word === "mil" && !seenThousand) {
			seenThousand = true;
			total += (current || 1) * 1000;
			current = 0;
		} else if (MILLION.has(word) && !seenThousand && !seenMillion) {
			seenMillion = true;
			total += (current || 1) * 1_000_000;
			current = 0;
		} else {
			break;
		}
		index++;
	}
	if (index === start) return null;
	return { cents: (total + current) * 100, next: index, decimals: false };
}

/**
 * Céntimos after the amount. After «con», a whole number from 1 to 99: «12 con 50».
 * Right after the amount, two digits or words from 10 to 99: «doce cincuenta», «12 50».
 */
function readCents(
	tokens: Token[],
	start: number,
	adjacent: boolean,
): { cents: number; next: number } | null {
	const norm = tokens[start]?.norm ?? "";
	if (adjacent && isDigits(norm) && !/^\d{2}$/.test(norm)) return null;
	const read = readNumber(tokens, start);
	if (!read || read.decimals || read.cents % 100 !== 0) return null;
	const cents = read.cents / 100;
	return cents >= (adjacent ? 10 : 1) && cents <= 99 ? { cents, next: read.next } : null;
}

/** «con 50» or «con 50 céntimos», and «y 50 céntimos»: after «y» only when it says céntimos. */
function readJoinedCents(tokens: Token[], start: number) {
	const joiner = tokens[start]?.norm;
	if (joiner !== "con" && joiner !== "y") return null;
	const read = readCents(tokens, start + 1, false);
	if (!read) return null;
	return joiner === "con" || CENTS_WORDS.has(tokens[read.next]?.norm ?? "") ? read : null;
}

function skipCurrency(tokens: Token[], start: number): number {
	let index = start;
	while (CURRENCY.has(tokens[index]?.norm ?? "")) index++;
	return index;
}

function readParts(tokens: Token[]): Part[] {
	const parts: Part[] = [];
	let index = 0;
	while (index < tokens.length) {
		const token = tokens[index];
		if (!token) break;
		const read = readNumber(tokens, index);
		if (read) {
			const inCents = !read.decimals && CENTS_WORDS.has(tokens[read.next]?.norm ?? "");
			let cents = inCents ? read.cents / 100 : read.cents;
			let next = skipCurrency(tokens, read.next);
			if (!read.decimals && !inCents) {
				// «12 con 50», «12 soles con 50 céntimos» or «1 sol y 50 céntimos».
				const joined = readJoinedCents(tokens, next);
				// «doce cincuenta»: two numbers in a row, the second one from 10 to 99.
				const adjacent = joined || cents >= 100_000 ? null : readCents(tokens, next, true);
				const extra = joined ?? adjacent;
				if (extra) {
					cents += extra.cents;
					next = skipCurrency(tokens, extra.next);
				}
			}
			parts.push({ type: "amount", cents });
			index = next;
		} else {
			if (!CURRENCY.has(token.norm)) {
				parts.push({ type: SEPARATORS.has(token.norm) ? "sep" : "word", token });
			}
			index++;
		}
	}
	return parts;
}

/**
 * Gives each word to an amount. Before the first amount and after the last, words go to that amount.
 * Between two amounts, the words right after the first one stay with it when a pause follows them
 * or they start with «de», «en», «para», «por»; everything else goes to the next amount.
 */
function owners(parts: Part[]): number[] {
	const owner = parts.map(() => 0);
	const amountAt = parts.flatMap((part, index) => (part.type === "amount" ? [index] : []));
	amountAt.forEach((at, nth) => {
		owner[at] = nth;
		const end = amountAt[nth + 1] ?? parts.length;
		const span = parts.slice(at + 1, end);
		const firstSep = span.findIndex((part) => part.type === "sep");
		const first = span[0];
		const withPreposition = first?.type === "word" && PREPOSITIONS.has(first.token.norm);
		let keepUntil = 0;
		if (end === parts.length || (firstSep < 0 && withPreposition)) keepUntil = span.length;
		else if (firstSep >= 0) keepUntil = firstSep;
		span.forEach((_, offset) => {
			owner[at + 1 + offset] = offset < keepUntil ? nth : nth + 1;
		});
	});
	return owner;
}

type Kind = { kind: "spend"; pocket: Envelope } | { kind: "income"; extra: ExtraType | null };

/** What the words say about the movement, or null when they say nothing. */
function classify(said: string[]): Kind | null {
	const has = (set: Set<string>) => said.some((word) => set.has(word));
	const explicit = said.map((word) => POCKET_WORDS.get(word)).find((pocket) => pocket);
	if (explicit === "savings" || has(SAVING_WORDS)) return { kind: "spend", pocket: "savings" };
	if (has(INCOME_WORDS) && !has(EXPENSE_WORDS)) {
		const extra = said.map((word) => EXTRA_WORDS.get(word)).find((type) => type);
		return { kind: "income", extra: extra ?? null };
	}
	if (explicit) return { kind: "spend", pocket: explicit };
	if (has(WANTS_WORDS)) return { kind: "spend", pocket: "wants" };
	if (has(NEEDS_WORDS) || has(EXPENSE_WORDS)) return { kind: "spend", pocket: "needs" };
	return null;
}

/** Part indexes of each stretch between pauses and «y»: «taxi 12 y café» has «taxi 12» and «café». */
function stretches(parts: Part[]): number[][] {
	const all: number[][] = [[]];
	parts.forEach((part, index) => {
		if (part.type === "sep") all.push([]);
		else all.at(-1)?.push(index);
	});
	return all.filter((stretch) => stretch.length > 0);
}

/** A spend, a saving or an income. Needs and Gustos are the same type: «menú y café 20» is one spend. */
function typeOf(words: string[]) {
	// Without the pocket: «gustos» or «ahorro» say where it goes, not what it is.
	const kind = classify(words.filter((word) => !POCKET_WORDS.has(word)));
	if (!kind) return null;
	if (kind.kind === "income") return "income";
	return kind.pocket === "savings" ? "saving" : "spend";
}

/** The envelope the concept words point to, or the income. Without the pocket said out loud. */
function envelopeOf(words: string[]) {
	const kind = classify(words.filter((word) => !POCKET_WORDS.has(word)));
	if (!kind) return null;
	return kind.kind === "income" ? "income" : kind.pocket;
}

/** What names the movement: the words left after verbs, articles, prepositions, pockets and fillers. */
const conceptOf = (words: string[]) =>
	words.filter(
		(word) =>
			!VERBS.has(word) && !EDGE_WORDS.has(word) && !POCKET_WORDS.has(word) && !FILLERS.has(word),
	);
const hasVerb = (words: string[]) => words.some((word) => VERBS.has(word));

/** The words of a stretch with no amount, and those of the stretch with the amount it would join. */
type Neighbours = {
	stretch: string[];
	home: string[];
	/** The home names its movement before the amount: «taxi» in «taxi 12». */
	homeBefore: boolean;
	/** The home says more after the amount: «de luz» in «12 de luz», «para mí» in «chifa 30 para mí». */
	homeAfter: boolean;
	/** The stretch comes before the amount, after another movement: «café» in «taxi 12, café, menú 15». */
	betweenAmounts: boolean;
	after: boolean;
};

/**
 * Whether a stretch with no amount is a movement of its own, with the amount empty, instead of part
 * of the amount next to it. A merge must never change what the other movement is: its type, or the
 * envelope of a whole «concept amount». In doubt it is one, so Escribir asks for its amount instead
 * of saving it merged: «delivery 30, una pizza» is blocked so «taxi 12, una galleta» never loses the
 * galleta.
 */
function standsAlone(around: Neighbours): boolean {
	const { stretch, home, homeBefore, homeAfter, betweenAmounts, after } = around;
	// Another type: «me pagaron 2500 y gasté», «taxi 12 y ahorré». Only a verb or an income word
	// says it: «ahorré 50, para el viaje» is still a saving.
	const type = typeOf(stretch.filter((word) => TYPE_WORDS.has(word)));
	const homeType = typeOf(home);
	if (type && homeType && type !== homeType) return true;
	const concept = conceptOf(stretch);
	// Only fillers or the pocket: «taxi 12 y ya», «tambo 18.50, gustos».
	if (concept.length === 0) return false;
	// The amount has no concept, so this is it: «compré pan y pagué 5», «el sueldo, 2500».
	if (!homeBefore && !homeAfter) return false;
	if (!after) {
		// Each with its own verb: «gasté en taxi y pagué 12 de luz».
		if (hasVerb(stretch) && hasVerb(home)) return true;
		// Before the first amount it names it: «luz y agua 80». Between two, in doubt, it is its
		// own: «taxi 12, café, menú 15».
		return betweenAmounts;
	}
	// How it was paid: «y lo pagué con tarjeta».
	if (concept.some((word) => PAYMENT.has(word))) return false;
	// A new verb after a whole movement starts another one: «taxi 12 y gasté en café».
	if (hasVerb(stretch)) return true;
	// The list of the concept said after the amount: «12 de luz y agua», «20 de menú y café».
	if (!homeBefore) return false;
	// Where or what for («, en el mercado») or the list of a detail («taxi 20 ida y vuelta»), unless
	// it would move the movement to another envelope: «taxi 12 al aeropuerto y café».
	const detail = QUALIFIERS.has(stretch.find((word) => !FILLERS.has(word)) ?? "") || homeAfter;
	return !detail || envelopeOf(home) !== envelopeOf([...home, ...stretch]);
}

/**
 * Gives each stretch with no amount that `standsAlone` a movement of its own, numbered after the
 * amounts. The rest keep the owner `owners` gave them.
 */
function apart(parts: Part[], owner: number[], amountCount: number): number[] {
	const result = [...owner];
	const all = stretches(parts);
	const wordsIn = (stretch: number[], nth: number) =>
		stretch.flatMap((index) => {
			const part = parts[index];
			return part?.type === "word" && owner[index] === nth ? [part.token.norm] : [];
		});
	let next = amountCount;
	all.forEach((stretch, at) => {
		if (stretch.some((index) => parts[index]?.type === "amount")) return;
		const nth = owner[stretch[0] ?? 0] ?? 0;
		const amountAt = parts.findIndex(
			(part, index) => part.type === "amount" && owner[index] === nth,
		);
		const homeAt = all.findIndex((other) => other.includes(amountAt));
		const home = all[homeAt] ?? [];
		/** Whether the home has a concept before the amount, or after it. */
		const said = (before: boolean) =>
			wordsIn(
				home.filter((index) => index < amountAt === before),
				nth,
			);
		const alone = standsAlone({
			stretch: wordsIn(stretch, nth),
			home: wordsIn(home, nth),
			homeBefore: conceptOf(said(true)).length > 0,
			// A concept or a detail with a preposition: «ida» in «taxi 20 ida», «para mí».
			homeAfter: said(false).some((word) => QUALIFIERS.has(word) || conceptOf([word]).length > 0),
			betweenAmounts: nth > 0,
			after: at > homeAt,
		});
		if (!alone) return;
		for (const index of stretch) result[index] = next;
		next++;
	});
	return result;
}

/** The concept: the words left after the verbs, with no articles or prepositions at the edges. */
function noteFrom(parts: Part[], owner: number[], nth: number): string {
	const kept: string[] = [];
	parts.forEach((part, index) => {
		if (owner[index] !== nth || part.type === "amount") return;
		if (part.type === "sep") {
			// «luz y agua» keeps its «y»; a pause between two words of the same movement is dropped.
			const joins =
				(part.token.norm === "y" || part.token.norm === "e") &&
				parts[index - 1]?.type === "word" &&
				parts[index + 1]?.type === "word" &&
				owner[index - 1] === nth &&
				owner[index + 1] === nth;
			if (joins) kept.push(part.token.text);
			return;
		}
		const { norm, text } = part.token;
		const next = parts[index + 1];
		// The pronoun of a verb leaves with it: «lo pagué con tarjeta» keeps «con tarjeta».
		const ofVerb = CLITICS.has(norm) && next?.type === "word" && VERBS.has(next.token.norm);
		if (!VERBS.has(norm) && !POCKET_WORDS.has(norm) && !ofVerb) kept.push(text);
	});
	const edge = (word = "") => EDGE_WORDS.has(normalize(word)) || FILLERS.has(normalize(word));
	while (kept.length > 0 && edge(kept[0])) kept.shift();
	while (kept.length > 0 && edge(kept.at(-1))) kept.pop();
	const note = kept.join(" ").slice(0, NOTE_MAX).trim();
	return note.charAt(0).toUpperCase() + note.slice(1);
}

function toMovement(kind: Kind, amountCents: number | null, note: string): Movement {
	const amount = amountCents ? amountCents : null;
	return kind.kind === "income"
		? { kind: "income", extra: kind.extra, amountCents: amount, note }
		: { kind: "spend", pocket: kind.pocket, amountCents: amount, note };
}

/**
 * One movement per amount: «taxi 12.50, menú 15 y 8 de pasaje» gives three. A stretch that is a
 * movement without an amount gives one more, with the amount empty: «taxi 12 y café» gives two.
 * Without any amount it gives one with an empty amount, only if some word is understood.
 * A movement whose words say nothing takes the kind of the one before it.
 */
export function interpret(text: string): Movement[] {
	const parts = readParts(tokenize(text));
	const amounts = parts.flatMap((part) => (part.type === "amount" ? [part.cents] : []));
	const owner = apart(parts, owners(parts), amounts.length);
	const wordsOf = (nth: number) =>
		parts.flatMap((part, index) =>
			part.type === "word" && owner[index] === nth ? [part.token.norm] : [],
		);

	if (amounts.length === 0) {
		const kind = classify(wordsOf(0));
		return kind ? [toMovement(kind, null, noteFrom(parts, owner, 0))] : [];
	}
	// In the order said: a movement without an amount can come before the amounts.
	const said = new Set(
		parts.flatMap((part, index) => (part.type === "sep" ? [] : [owner[index] ?? 0])),
	);
	let previous: Kind = { kind: "spend", pocket: "needs" };
	return [...said].map((nth) => {
		previous = classify(wordsOf(nth)) ?? previous;
		return toMovement(previous, amounts[nth] ?? null, noteFrom(parts, owner, nth));
	});
}
