import { describe, expect, test } from "vitest";
import { afterAuth, GRACE_MS, onStateChange } from "@/features/lock/lock-rules";

describe("afterAuth", () => {
	test("the fingerprint, the face or the screen lock opens it", () => {
		expect(afterAuth({ success: true })).toBe("open");
	});

	test.each(["user_cancel", "system_cancel", "app_cancel", "user_fallback"])(
		"%s keeps it locked, without asking again by itself",
		(error) => {
			expect(afterAuth({ success: false, error })).toBe("locked");
		},
	);

	test.each(["lockout", "authentication_failed", "timeout", "unknown"])(
		"%s keeps it locked",
		(error) => {
			expect(afterAuth({ success: false, error })).toBe("locked");
		},
	);

	// Android: no biometric hardware and no screen lock; iOS: no passcode.
	test.each(["not_enrolled", "passcode_not_set"])(
		"%s: nothing to ask for, so it turns off and opens",
		(error) => {
			expect(afterAuth({ success: false, error })).toBe("off");
		},
	);

	test("a sensor busy for a moment does not turn it off", () => {
		expect(afterAuth({ success: false, error: "not_available" })).toBe("locked");
	});
});

describe("onStateChange", () => {
	const at = 1_000_000;
	const on = { on: true, asking: false };

	test("going to the back starts the time away", () => {
		expect(onStateChange("background", { ...on, leftAt: null, now: at })).toEqual({
			leftAt: at,
			lock: false,
		});
	});

	test("off, going to the back counts nothing", () => {
		expect(
			onStateChange("background", { on: false, asking: false, leftAt: null, now: at }),
		).toEqual({
			leftAt: null,
			lock: false,
		});
	});

	test("back within the grace, it opens without asking", () => {
		expect(onStateChange("active", { ...on, leftAt: at, now: at + GRACE_MS - 1 })).toEqual({
			leftAt: null,
			lock: false,
		});
	});

	test("back after the grace, it locks", () => {
		expect(onStateChange("active", { ...on, leftAt: at, now: at + GRACE_MS })).toEqual({
			leftAt: null,
			lock: true,
		});
	});

	test("turned off while away, it does not lock", () => {
		expect(
			onStateChange("active", { on: false, asking: false, leftAt: at, now: at + GRACE_MS * 10 }),
		).toEqual({ leftAt: null, lock: false });
	});

	test("the notifications pulled down or the app switcher are not leaving", () => {
		expect(onStateChange("inactive", { ...on, leftAt: null, now: at })).toEqual({
			leftAt: null,
			lock: false,
		});
	});

	test("the system's screen lock sends it to the back while asking: that is not leaving", () => {
		expect(onStateChange("background", { on: true, asking: true, leftAt: null, now: at })).toEqual({
			leftAt: null,
			lock: false,
		});
		expect(
			onStateChange("active", { on: true, asking: true, leftAt: null, now: at + GRACE_MS * 2 }),
		).toEqual({ leftAt: null, lock: false });
	});

	test("a short time away does not add up with a later glance at the notifications", () => {
		const back = onStateChange("active", { ...on, leftAt: at, now: at + 10_000 });
		expect(back.lock).toBe(false);
		const inactive = onStateChange("inactive", { ...on, leftAt: back.leftAt, now: at + 50_000 });
		expect(onStateChange("active", { ...on, leftAt: inactive.leftAt, now: at + 51_000 }).lock).toBe(
			false,
		);
	});
});
