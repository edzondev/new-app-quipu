import assert from "node:assert/strict";
import { test } from "node:test";
import { staticAssetHeadersFile } from "./security-headers.ts";

test("static _headers repeats the Worker security headers", () => {
	const file = staticAssetHeadersFile("https://happy-animal-123.convex.cloud");
	assert.match(file, /^\/\*\n/);
	assert.match(file, /x-frame-options: DENY/i);
	assert.match(file, /connect-src 'self' https:\/\/happy-animal-123\.convex\.cloud/);
	assert.match(file, /content-security-policy-report-only:/i);
});
