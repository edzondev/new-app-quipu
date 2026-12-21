import { Resend } from "@convex-dev/resend";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { components } from "../convex/_generated/api";
import { getPlusStatus } from "../convex/model/plus";
import { type Harness, harness, post } from "./harness";

const REVIEWER = "revision@quipu.test";
const CODE = "424242";
const OTHER = "ana@quipu.test";

const env = process.env;
const saved = { ...env };

// Assigning undefined to process.env would store the text "undefined".
function setEnv(key: string, value: string | undefined) {
	if (value === undefined) delete env[key];
	else env[key] = value;
}

beforeEach(() => {
	// Real delivery, so the tests see whether Resend is called.
	delete env.OTP_DELIVERY;
	env.RESEND_FROM = "Quipu <hola@quipu.test>";
	env.RESEND_API_KEY = "re_test";
	env.REVIEWER_EMAIL = REVIEWER;
	env.REVIEWER_OTP = CODE;
});

afterEach(() => {
	for (const key of [
		"OTP_DELIVERY",
		"RESEND_FROM",
		"RESEND_API_KEY",
		"REVIEWER_EMAIL",
		"REVIEWER_OTP",
	])
		setEnv(key, saved[key]);
	vi.restoreAllMocks();
});

const spyResend = () => vi.spyOn(Resend.prototype, "sendEmail");

async function requestCode(t: Harness, email: string) {
	const res = await post(t, "/email-otp/send-verification-otp", { email, type: "sign-in" });
	expect(res.ok, await res.clone().text()).toBe(true);
}

const signInWith = (t: Harness, email: string, otp: string) =>
	post(t, "/sign-in/email-otp", { email, otp, name: "Revisión" });

async function plusOf(t: Harness, email: string) {
	const user = await t.query(components.betterAuth.adapter.findOne, {
		model: "user",
		where: [{ field: "email", value: email }],
	});
	return t.run((ctx) => getPlusStatus(ctx, user._id));
}

/** The code inside the email Resend was asked to send to this address. */
function mailedCode(resend: ReturnType<typeof spyResend>, email: string) {
	for (const call of resend.mock.calls) {
		// The spy is typed by the overload that takes the sender as a string; auth.ts sends an object.
		const mail: unknown = call[1];
		if (typeof mail !== "object" || mail === null || !("to" in mail) || mail.to !== email) continue;
		if ("text" in mail && typeof mail.text === "string") return mail.text.match(/\b\d{6}\b/)?.[0];
	}
	return undefined;
}

test("the review account gets the fixed code without email, rejects others, and has Plus", async () => {
	const t = harness();
	const resend = spyResend();

	// Upper case counts too.
	await requestCode(t, "Revision@Quipu.TEST");
	expect(resend).not.toHaveBeenCalled();

	expect((await signInWith(t, REVIEWER, "000000")).ok).toBe(false);
	expect((await signInWith(t, REVIEWER, CODE)).status).toBe(200);

	expect(await plusOf(t, REVIEWER)).toEqual({
		source: "polar",
		manageUrl: "http://localhost:3000/settings",
	});
});

test("any other address gets a random code by email and no free Plus", async () => {
	const t = harness();
	const resend = spyResend();

	await requestCode(t, OTHER);
	expect(resend).toHaveBeenCalledTimes(1);
	const otp = mailedCode(resend, OTHER);
	expect(otp).toMatch(/^\d{6}$/);

	expect((await signInWith(t, OTHER, otp ?? "")).status).toBe(200);
	expect(await plusOf(t, OTHER)).toBeNull();
});

test.each([
	["REVIEWER_EMAIL is missing", { REVIEWER_EMAIL: undefined }],
	["REVIEWER_OTP is missing", { REVIEWER_OTP: undefined }],
	["REVIEWER_OTP is not 6 digits", { REVIEWER_OTP: "12345" }],
])("off when %s: the review address is like any other", async (_, over) => {
	for (const [key, value] of Object.entries(over)) setEnv(key, value);
	const t = harness();
	const resend = spyResend();

	await requestCode(t, REVIEWER);
	expect(resend).toHaveBeenCalledTimes(1);
	const otp = mailedCode(resend, REVIEWER);
	expect(otp).toMatch(/^\d{6}$/);

	expect((await signInWith(t, REVIEWER, otp ?? "")).status).toBe(200);
	expect(await plusOf(t, REVIEWER)).toBeNull();
});
