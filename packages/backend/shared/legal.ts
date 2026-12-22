/**
 * The fixed facts of the legal side. The Términos, the Política de Privacidad, «Eliminar cuenta», the
 * Libro de Reclamaciones and its emails read them from here. What is in brackets is still to be filled.
 */

/** Who answers for Quipu before the law. */
export const PROVIDER = {
	name: "Edzon Perez Castillo",
	ruc: "10748248621",
	address: "Av. San Martín Mz. 41 Lt. 6, San Juan de Lurigancho, Lima, Lima",
	email: "soportequipu@gmail.com",
};

/** The version of the Términos and the Política de Privacidad. Raising it asks everyone to accept again. */
export const TERMS_VERSION = "2.1";
/** The day the three texts take effect. */
export const EFFECTIVE_DATE = "01-01-2027";

export const SITE_DOMAIN = "quipu-finance.app";
/** Where the account is deleted on the web, after signing in. */
export const DELETE_ACCOUNT_URL = "https://quipu-finance.app/eliminar-cuenta";

/** The code of the data bank and its cross-border flow before the ANPD. */
export const RNPDP_CODE = "PN-2026-864";
/** Where Convex keeps the data. */
export const CONVEX_REGION = "US East (N. Virginia)";

/** What the web says Plus costs. Google Play and Polar charge what is set in their dashboards. */
export const PLUS_PRICE = { month: "S/ 12.90", year: "S/ 89.90" };
