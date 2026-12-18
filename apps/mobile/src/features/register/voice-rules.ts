import { interpret } from "./interpret";

// Peru first, then Latin America, then any Spanish.
const PREFERRED = ["es-pe", "es-419", "es-us", "es-mx", "es-es"];
const FALLBACK = "es-PE";

/** Words the recognizer should expect, to bias it toward them. */
export const CONTEXT_WORDS = [
	"S/",
	"soles",
	"lucas",
	"menú",
	"pasaje",
	"combi",
	"taxi",
	"sueldo",
	"gratificación",
	"Necesidades",
	"Gustos",
	"Ahorro",
];

function findSpanish(locales: string[]): string | undefined {
	const tag = (locale: string) => locale.replace("_", "-").toLowerCase();
	return (
		PREFERRED.flatMap((wanted) => locales.filter((locale) => tag(locale) === wanted))[0] ??
		locales.find((locale) => tag(locale).startsWith("es-"))
	);
}

/**
 * The Spanish to listen in. One installed on the phone wins, so it can be recognized there.
 * Android 12 and earlier list no locales: es-PE then.
 */
export function pickLocale(installed: string[], supported: string[]) {
	const onPhone = findSpanish(installed);
	if (onPhone) return { lang: onPhone, installed: true };
	return { lang: findSpanish(supported) ?? FALLBACK, installed: false };
}

/** Of the recognizer's alternatives, the first one with an amount the interpreter can read. */
export function pickTranscript(alternatives: string[]): string {
	return (
		alternatives.find((text) =>
			interpret(text).some((movement) => movement.amountCents !== null),
		) ??
		alternatives[0] ??
		""
	);
}
