import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Harness, harness, START } from "./harness";

const REVIEWER = "revision@quipu.test";

const error = vi.spyOn(console, "error");

beforeEach(() => {
	vi.useFakeTimers({ now: new Date(START) }); // noon in Lima
	vi.spyOn(console, "log").mockImplementation(() => {});
	error.mockReset();
	vi.stubEnv("REVIEWER_EMAIL", REVIEWER);
	vi.stubEnv("REVIEWER_OTP", "424242");
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

async function ask(t: Harness, email: string, ip: string) {
	const from = t.withRequestMetadata({ ip });
	const res = await from.fetch("/api/auth/email-otp/send-verification-otp", {
		method: "POST",
		headers: { "content-type": "application/json", origin: "http://localhost:3000" },
		body: JSON.stringify({ email, type: "sign-in" }),
	});
	return res.status;
}

test("one address: a code every 90 s and 6 an hour", async () => {
	const t = harness();
	expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(200);
	expect(await ask(t, "Ana@quipu.test", "2.2.2.2")).toBe(429);
	for (let i = 0; i < 5; i++) {
		vi.advanceTimersByTime(90_000);
		expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(200);
	}
});
