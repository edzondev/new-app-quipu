import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../convex/_generated/api";
import { type Harness, harness, START } from "./harness";

const HOUR = 60 * 60_000;
const REVIEWER = "revision@quipu.test";

beforeEach(() => {
	vi.useFakeTimers({ now: new Date(START) }); // noon in Lima
	vi.spyOn(Math, "random").mockReturnValue(0); // the hours start now, not at a random minute
	vi.spyOn(console, "log").mockImplementation(() => {});
	vi.stubEnv("REVIEWER_EMAIL", REVIEWER);
	vi.stubEnv("REVIEWER_OTP", "424242");
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});

/** Asks for a code as the web and the app do. */
async function ask(t: Harness, email: string, ip: string) {
	const res = await t
		.withRequestMetadata({ ip })
		.fetch("/api/auth/email-otp/send-verification-otp", {
			method: "POST",
			headers: { "content-type": "application/json", origin: "http://localhost:3000" },
			body: JSON.stringify({ email, type: "sign-in" }),
		});
	return res.status;
}

/** `count` people ask for their first code. Returns how many were accepted. */
async function crowd(t: Harness, count: number, ipOf = (n: number) => `10.0.0.${n}`) {
	let accepted = 0;
	for (let n = 0; n < count; n++) {
		const ok = await t
			.withRequestMetadata({ ip: ipOf(n) })
			.mutation(internal.rateLimits.reserveCodeSend, {
				email: `${crypto.randomUUID()}@quipu.test`,
				sendsEmail: true,
			});
		if (ok) accepted++;
	}
	return accepted;
}

test("one address: a code every 90 s and 6 an hour", async () => {
	const t = harness();
	expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(200);
	expect(await ask(t, "Ana@quipu.test", "2.2.2.2")).toBe(429);
	for (let i = 0; i < 5; i++) {
		vi.advanceTimersByTime(90_000);
		expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(200);
	}
	vi.advanceTimersByTime(90_000);
	expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(429);
	expect(await ask(t, "luis@quipu.test", "1.1.1.1")).toBe(200);
});

test("one connection: 30 an hour, without stopping the others", async () => {
	const t = harness();
	expect(await crowd(t, 40, () => "1.1.1.1")).toBe(30);
	expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(429);
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(200);

	vi.advanceTimersByTime(HOUR);
	expect(await ask(t, "luis@quipu.test", "1.1.1.1")).toBe(200);
});

test("one IPv6 connection counts once, whatever address it uses", async () => {
	const t = harness();
	expect(await crowd(t, 40, (n) => `2001:db8:1:2:${n}::1`)).toBe(30);
	expect(await ask(t, "ana@quipu.test", "2001:db8:1:3::1")).toBe(200);
});

test("everyone: 100 an hour, with a line in the logs at 80 and at 100", async () => {
	const t = harness();
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	expect(await crowd(t, 79)).toBe(79);
	expect(error).not.toHaveBeenCalled();
	expect(await crowd(t, 30)).toBe(21);
	expect(error.mock.calls).toEqual([
		["Códigos · allCodesPerHour · 80 de 100"],
		["Códigos · allCodesPerHour · 100 de 100"],
	]);
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(429);

	vi.advanceTimersByTime(HOUR);
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(200);
});

test("everyone: 500 a day, until midnight in Lima", async () => {
	const t = harness();
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	for (let hour = 0; hour < 5; hour++) {
		// The 10 that do not fit in the hour must not count for the day.
		expect(await crowd(t, 110)).toBe(100);
		vi.advanceTimersByTime(HOUR);
	}
	expect(error.mock.calls.flat().filter((line) => line.includes("PerDay"))).toEqual([
		"Códigos · allCodesPerDay · 400 de 500",
		"Códigos · allCodesPerDay · 500 de 500",
	]);
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(429);

	vi.setSystemTime(new Date("2026-10-21T04:59:00.000Z"));
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(429);
	vi.setSystemTime(new Date("2026-10-21T05:00:00.000Z"));
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(200);
});

test("a request rejected by its address uses nothing of its connection", async () => {
	const t = harness();
	expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(200);
	for (let i = 0; i < 5; i++) expect(await ask(t, "ana@quipu.test", "1.1.1.1")).toBe(429);
	expect(await crowd(t, 40, () => "1.1.1.1")).toBe(29);
});

test("the review account enters with everything full, and uses nothing of the others", async () => {
	const t = harness();
	vi.spyOn(console, "error").mockImplementation(() => {});
	expect(await ask(t, REVIEWER, "1.1.1.1")).toBe(200);
	expect(await ask(t, REVIEWER, "1.1.1.1")).toBe(429); // its own 90 s stay
	expect(await crowd(t, 40, () => "1.1.1.1")).toBe(30);
	expect(await crowd(t, 80)).toBe(70);

	vi.advanceTimersByTime(90_000);
	expect(await ask(t, "ana@quipu.test", "2.2.2.2")).toBe(429);
	expect(await ask(t, REVIEWER, "1.1.1.1")).toBe(200);
});
