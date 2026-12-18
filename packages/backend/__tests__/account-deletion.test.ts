import { afterEach, test, expect, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import { harness, onboardUser, sendCode, subscribe } from "./harness";
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});
test("deletes only the signed-in user, including credentials and outstanding codes", async () => {
	const t = harness();
	const email = "ana@correo.com";
	const ana = await onboardUser(t, email, "Ana");
	const other = await onboardUser(t, "otro@correo.com", "Luis");
	for (const person of [ana, other])
		await person.as.mutation(api.goals.add, { name: "Viaje", targetCents: 10000 });
	vi.advanceTimersByTime(91000);
	await sendCode(t, email);
	await t.mutation(components.betterAuth.adapter.create, {
		input: {
			model: "passkey",
			data: {
				userId: ana.userId,
				publicKey: "key",
				credentialID: "credential",
				counter: 0,
				deviceType: "singleDevice",
				backedUp: false,
			},
		},
	});

	await expect(t.action(api.accountDeletion.deleteAccount, {})).rejects.toThrow();
	await ana.as.action(api.accountDeletion.deleteAccount, {});
	for (const table of ["profiles", "goals", "transactions", "cycles"] as const) {
		const rows = await t.run((ctx) => ctx.db.query(table).take(10));
		expect(rows.map((row) => row.userId)).toEqual([other.userId]);
	}
	for (const model of ["user", "session", "passkey", "account", "verification"] as const) {
		const where =
			model === "user"
				? [{ field: "_id" as const, value: ana.userId }]
				: model === "verification"
					? [{ field: "identifier" as const, value: "sign-in-otp-" + email }]
					: [{ field: "userId" as const, value: ana.userId }];
		expect(await t.query(components.betterAuth.adapter.findOne, { model, where })).toBeNull();
	}
	await expect(
		ana.as.mutation(api.goals.add, { name: "Viaje", targetCents: 500 }),
	).rejects.toThrow();
	expect(await other.as.query(api.profiles.myProfile, {})).toMatchObject({ name: "Luis" });
});

test("deletion continues immediately beyond one batch", async () => {
	const t = harness();
	const user = await onboardUser(t, "batch@correo.com", "Ana");
	await t.run(async (ctx) => {
		const cycle = await ctx.db.query("cycles").first();
		if (!cycle) throw new Error("Missing cycle");
		for (let i = 0; i < 1000; i++)
			await ctx.db.insert("transactions", {
				userId: user.userId,
				cycleId: cycle._id,
				date: cycle.startDate,
				amountCents: 1,
				kind: "expense",
				envelope: "needs",
			});
	});
	await user.as.action(api.accountDeletion.deleteAccount, {});
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	for (const table of ["profiles", "cycles", "transactions"] as const)
		expect(await t.run((ctx) => ctx.db.query(table).first())).toBeNull();
});

/** Polar's answer to the customer delete, and the requests that reached it. */
function polarAnswers(status: number) {
	const body =
		status === 204 ? null : JSON.stringify({ error: "ResourceNotFound", detail: "Not found" });
	return vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status }));
}

async function subscriber() {
	const t = harness();
	const user = await onboardUser(t, "camila@correo.com", "Camila Rojas");
	await subscribe(t, user.userId);
	return { t, user };
}

const profiles = (t: ReturnType<typeof harness>) =>
	t.run((ctx) => ctx.db.query("profiles").take(10));

test("a subscriber's Polar customer is deleted and anonymized, which cancels the subscription", async () => {
	const { t, user } = await subscriber();
	const polar = polarAnswers(204);
	await user.as.action(api.accountDeletion.deleteAccount, {});
	expect(polar).toHaveBeenCalledTimes(1);
	const [url, init] = polar.mock.calls[0] ?? [];
	expect(String(url)).toMatch(new RegExp(`/v1/customers/cus_${user.userId}\\?anonymize=true$`));
	expect(init?.method).toBe("DELETE");
	expect(new Headers(init?.headers).get("Polar-Version")).toBe("2026-10");
	expect(await profiles(t)).toEqual([]);
});

test("a customer Polar no longer has does not stop the deletion", async () => {
	const { t, user } = await subscriber();
	polarAnswers(404);
	await user.as.action(api.accountDeletion.deleteAccount, {});
	expect(await profiles(t)).toEqual([]);
});

test("when Polar fails, nothing is erased and the person can try again", async () => {
	const { t, user } = await subscriber();
	polarAnswers(500);
	await expect(user.as.action(api.accountDeletion.deleteAccount, {})).rejects.toThrow();
	expect(await profiles(t)).toHaveLength(1);

	polarAnswers(204);
	await user.as.action(api.accountDeletion.deleteAccount, {});
	expect(await profiles(t)).toEqual([]);
});

test("someone who never subscribed is deleted without calling Polar", async () => {
	const t = harness();
	const user = await onboardUser(t, "luis@correo.com", "Luis");
	const polar = polarAnswers(204);
	await user.as.action(api.accountDeletion.deleteAccount, {});
	expect(polar).not.toHaveBeenCalled();
	expect(await profiles(t)).toEqual([]);
});
