import { afterEach, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { BAD_INPUT } from "../convex/model/input";
import { couple, harness, signIn } from "./couple";

afterEach(() => {
	vi.useRealTimers();
});

test("setName without a session is refused", async () => {
	const t = harness();
	await expect(t.mutation(api.profiles.setName, { name: "Ana" })).rejects.toThrow(
		"Unauthenticated",
	);
});

test("setName saves the trimmed name and myProfile shows it", async () => {
	const t = harness();
	const luz = await signIn(t, "luz@correo.com", "");
	await luz.mutation(api.profiles.setName, { name: "  Luz Mar  " });
	expect((await luz.query(api.profiles.myProfile, {}))?.name).toBe("Luz Mar");
});

test("setName refuses an empty or blank name and keeps the old one", async () => {
	const t = harness();
	const luz = await signIn(t, "luz@correo.com", "Luz");
	await expect(luz.mutation(api.profiles.setName, { name: "" })).rejects.toThrow(BAD_INPUT);
	await expect(luz.mutation(api.profiles.setName, { name: "   " })).rejects.toThrow(BAD_INPUT);
	expect((await luz.query(api.profiles.myProfile, {}))?.name).toBe("Luz");
});

test("setName takes 40 characters and refuses 41", async () => {
	const t = harness();
	const luz = await signIn(t, "luz@correo.com", "Luz");
	await expect(luz.mutation(api.profiles.setName, { name: "a".repeat(41) })).rejects.toThrow(
		BAD_INPUT,
	);
	await luz.mutation(api.profiles.setName, { name: "b".repeat(40) });
	expect((await luz.query(api.profiles.myProfile, {}))?.name).toBe("b".repeat(40));
});

test("the partner sees the new name instead of «Alguien»", async () => {
	const { t, ana, code } = await couple();
	const luz = await signIn(t, "luz@correo.com", "");
	expect(await luz.mutation(api.household.joinHousehold, { code })).toEqual({ ok: true });
	expect((await ana.as.query(api.household.get, {}))?.partnerName).toBe("Alguien");

	await luz.mutation(api.profiles.setName, { name: "Luz Mar" });
	expect((await ana.as.query(api.household.get, {}))?.partnerName).toBe("Luz");
});
