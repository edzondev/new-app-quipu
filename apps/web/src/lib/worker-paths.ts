/** HTML routes that still need the Worker when no static file matches. */
const WORKER_PAGES = new Set([
	"/",
	"/terminos",
	"/privacidad",
	"/libro-de-reclamaciones",
	"/eliminar-cuenta",
	"/sign-in",
	"/aceptar",
	"/onboarding",
	"/home",
	"/movements",
	"/savings",
	"/settings",
]);

/** App routes served as a static SPA shell so a document request skips the Worker. */
export const STATIC_APP_SHELL_PATHS = [
	"/home",
	"/movements",
	"/savings",
	"/settings",
	"/sign-in",
	"/aceptar",
	"/onboarding",
] as const;

export const PRERENDER_PATHS = new Set([
	"/",
	"/terminos",
	"/privacidad",
	"/libro-de-reclamaciones",
	"/eliminar-cuenta",
]);

function normalizePath(pathname: string) {
	if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
	return pathname;
}

/** True when this request must run TanStack (API, server functions, or a known page fallback). */
export function shouldRunAppWorker(pathname: string) {
	if (pathname.startsWith("/api/") || pathname === "/api") return true;
	if (pathname.startsWith("/_serverFn/") || pathname === "/_serverFn") return true;
	return WORKER_PAGES.has(normalizePath(pathname));
}
