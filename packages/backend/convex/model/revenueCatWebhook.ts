async function sha256(text: string) {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/**
 * RevenueCat sends the Authorization header set in its dashboard: it must be exactly
 * `Bearer <secret>`. Convex has no timingSafeEqual, so both sides are hashed to the same length
 * and every byte is compared, with no early exit.
 */
export async function verifyAuthorization(secret: string, header: string | null) {
	if (!secret || header === null) return false;
	const [given, expected] = await Promise.all([sha256(header), sha256(`Bearer ${secret}`)]);
	let diff = 0;
	for (let i = 0; i < expected.length; i++) diff |= (given[i] ?? 0) ^ (expected[i] ?? 0);
	return diff === 0;
}
