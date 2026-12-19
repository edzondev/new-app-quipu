// When Quipu asks for the fingerprint, face or screen lock again, and what an attempt ended in.
// Apart from the hook so Vitest can run it.

/** Away less than this, Quipu opens without asking: sharing the CSV or a short call. */
export const GRACE_MS = 30_000;

/**
 * What a change of the app's state does: from when it is away, and whether it locks now. Only the back
 * counts: a notification pulled down or the app switcher is «inactive». While the system asks, its
 * screen lock sends Quipu to the back: that is not leaving. Turned off in Ajustes, it does not lock.
 */
export function onStateChange(
	state: string,
	{ leftAt, on, asking, now }: { leftAt: number | null; on: boolean; asking: boolean; now: number },
): { leftAt: number | null; lock: boolean } {
	if (asking) return { leftAt, lock: false };
	if (state === "background") return { leftAt: on ? now : null, lock: false };
	// Back in front, the time away starts again next time.
	if (state === "active")
		return { leftAt: null, lock: on && leftAt !== null && now - leftAt >= GRACE_MS };
	return { leftAt, lock: false };
}

type Result = { success: true } | { success: false; error: string };

/**
 * Open; locked, cancelled or failed, until the person taps «Desbloquear»; or off, because the phone
 * no longer has a fingerprint, face or screen lock to ask for. A sensor that is busy for a moment
 * does not turn it off.
 */
export function afterAuth(result: Result): "open" | "locked" | "off" {
	if (result.success) return "open";
	return result.error === "not_enrolled" || result.error === "passcode_not_set" ? "off" : "locked";
}
