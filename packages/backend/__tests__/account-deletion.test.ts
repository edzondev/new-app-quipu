import { afterEach, test, expect, vi } from "vitest";
import { api, components } from "../convex/_generated/api";
import { harness, onboardUser, sendCode } from "./harness";
afterEach(() => {
	vi.useRealTimers();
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

	await expect(t.mutation(api.accountDeletion.deleteAccount, {})).rejects.toThrow();
	await ana.as.mutation(api.accountDeletion.deleteAccount, {});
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
	await user.as.mutation(api.accountDeletion.deleteAccount, {});
	await t.finishAllScheduledFunctions(vi.runAllTimers);
	for (const table of ["profiles", "cycles", "transactions"] as const)
		expect(await t.run((ctx) => ctx.db.query(table).first())).toBeNull();
});
