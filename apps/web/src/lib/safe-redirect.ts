const PROBE_ORIGIN = "https://quipu.invalid";
export function safeRedirect(value: unknown): string {
	if (typeof value !== "string" || !value.startsWith("/")) return "/home";
	if (value.startsWith("//") || value.startsWith("/\\")) return "/home";
	// oxlint-disable-next-line no-control-regex -- control characters are exactly what is refused
	if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/home";
	try {
		return new URL(value, PROBE_ORIGIN).origin === PROBE_ORIGIN ? value : "/home";
	} catch {
		return "/home";
	}
}
