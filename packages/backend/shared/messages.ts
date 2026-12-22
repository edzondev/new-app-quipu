/** Errors the apps tell apart to show their own sheet. The server throws them as ConvexError. */
export const NEED_PLUS = "Esto es de Quipu Plus.";
export const TOO_MANY_MOVEMENTS = "Anoto hasta 20 movimientos por frase. Dímelos en partes.";
export const DAILY_LIMIT =
	"Por hoy llegaste al límite. Mañana puedes seguir anotando por voz o escribiendo.";
export const MONTHLY_QUESTIONS = "Ya usaste tus 3 preguntas del mes.";
export const RULES_LIMIT = "Ya tienes 2 reglas.";
/** A question the server cannot answer with the person's movements. */
export const CANNOT_ANSWER = "Eso aún no lo respondo.";
/** The most any amount can be. The server throws it; web's Configuración says it before moving on. */
export const MAX_AMOUNT_CENTS = 100_000_000;
export const OVER_MAX_AMOUNT = "El monto máximo es S/ 1 000 000";
