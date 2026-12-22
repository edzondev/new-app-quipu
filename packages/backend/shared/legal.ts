/**
 * The fixed facts of the legal side. The Términos, the Política de Privacidad, «Eliminar cuenta», the
 * Libro de Reclamaciones and its emails read them from here. What is in brackets is still to be filled.
 */

/** Who answers for Quipu before the law. */
export const PROVIDER = {
	name: "Edzon Perez [APELLIDOS COMPLETOS]",
	ruc: "10748248621",
	address: "Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima, Lima",
	email: "soportequipu@gmail.com",
};

/** The version of the Términos and the Política de Privacidad. Raising it asks everyone to accept again. */
export const TERMS_VERSION = "2.1";
/** The day the three texts take effect. */
export const EFFECTIVE_DATE = "[FECHA DE VIGENCIA]";
/** Where the earlier versions can be read. */
export const HISTORY_URL = "[ENLACE AL HISTORIAL]";

export const SITE_DOMAIN = "quipu-finance.app";
/** Where the account is deleted on the web, after signing in. */
export const DELETE_ACCOUNT_URL =
	"[URL APP WEB, p. ej. https://app.quipu-finance.app/eliminar-cuenta]";

/** The code of the data bank and its cross-border flow before the ANPD. */
export const RNPDP_CODE = "[CÓDIGO RNPDP]";
/** Where Convex keeps the data. */
export const CONVEX_REGION =
	"[REGIÓN CONVEX — confirmar en dashboard: p. ej. Estados Unidos (AWS us-east-1)]";

/** What the web says Plus costs. Google Play and Polar charge what is set in their dashboards. */
export const PLUS_PRICE = { month: "S/ 12.90", year: "S/ 89.90" };
