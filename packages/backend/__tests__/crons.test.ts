import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, components, internal } from "../convex/_generated/api";
import { DAY, type Harness, harness, START } from "./harness";

beforeEach(() => {
	vi.useFakeTimers({ now: new Date(START) });
});
afterEach(() => {
	vi.useRealTimers();
});

async function sendEmail(t: Harness) {
	const emailId = await t.mutation(components.resend.lib.createManualEmail, {
		from: "Quipu <hola@quipu.test>",
		to: "ana@quipu.test",
		subject: "Tu código",
	});
	await t.mutation(components.resend.lib.updateManualEmail, { emailId, status: "sent" });
	return () => t.query(components.resend.lib.getStatus, { emailId });
}

test("a sent email is kept some days, then deleted; the Libro de Reclamaciones stays", async () => {
	const t = harness();
	await t.mutation(api.claims.file, {
		name: "Ana Torres Rojas",
		document: "45678912",
		replyBy: "email",
		email: "ana@quipu.test",
		service: "free",
		kind: "queja",
		detail: "Nadie me respondió.",
	});
	const old = await sendEmail(t);

	vi.setSystemTime(Date.now() + 5 * DAY);
	const recent = await sendEmail(t);
	await t.mutation(internal.crons.deleteOldEmails, {});
	expect(await old()).toMatchObject({ status: "sent" });

	vi.setSystemTime(Date.now() + 1 * DAY + 1);
	await t.mutation(internal.crons.deleteOldEmails, {});
	expect(await old()).toBeNull();
	expect(await recent()).toMatchObject({ status: "sent" });
	expect(await t.run((ctx) => ctx.db.query("claims").take(2))).toHaveLength(1);
});
