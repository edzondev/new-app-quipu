import { buildContentSecurityPolicy } from "./content-security-policy.ts";

/** Same headers the Worker already set on every SSR response. */
export function applySecurityHeaders(headers: Headers, convexUrl: string) {
	headers.set("Content-Security-Policy-Report-Only", buildContentSecurityPolicy(convexUrl));
	headers.set("Strict-Transport-Security", "max-age=86400");
	headers.set("X-Frame-Options", "DENY");
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
}

/** `_headers` body so prerendered HTML keeps those headers when the Worker is skipped. */
export function staticAssetHeadersFile(convexUrl: string): string {
	const headers = new Headers();
	applySecurityHeaders(headers, convexUrl);
	const lines = ["/*"];
	headers.forEach((value, name) => {
		lines.push(`  ${name}: ${value}`);
	});
	return `${lines.join("\n")}\n`;
}
