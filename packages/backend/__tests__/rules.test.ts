// Rules said once, «Yape a doña Rosa siempre es mercado»: saved, kept apart per person, limited on
// Gratis, and first when the interpreter chooses an envelope.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { RULES_LIMIT } from "../shared/messages";
import { ruleFor, ruleKey } from "../shared/rules";
import { harness, onboardUser, subscribe } from "./harness";
import { languageModel, modelFinds, modelSaysRule } from "./openai-mock";

beforeEach(() => {
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

type Person = Awaited<ReturnType<typeof onboardUser>>;

function use(person: Person) {
	return {
		add: (match: string, envelope: "needs" | "wants", note: string | null = null) =>
			person.as.mutation(api.rules.add, { match, note, envelope }),
		list: () => person.as.query(api.rules.list, {}),
		remove: (id: Id<"rules">) => person.as.mutation(api.rules.remove, { id }),
		ask: (text: string) => person.as.action(api.interpreter.interpret, { text }),
	};
}

async function people() {
	const t = harness();
	const ana = await onboardUser(t, "ana@correo.com", "Ana");
	const luis = await onboardUser(t, "luis@correo.com", "Luis");
	return { t, ana, luis, asAna: use(ana), asLuis: use(luis) };
}

describe("the key of a rule", () => {
	test.each([
		["Doña Rosa", "dona rosa"],
		["  YAPE   a doña-Rosa!! ", "yape a dona rosa"],
		["Café, Tambo.", "cafe tambo"],
		["¿?¡!", ""],
	])("«%s» is «%s»", (text, key) => {
		expect(ruleKey(text)).toBe(key);
	});

	const rules = [
		{ key: ruleKey("Yape"), name: "yape" },
		{ key: ruleKey("Yape a doña Rosa"), name: "rosa" },
		{ key: ruleKey("Tambo"), name: "tambo" },
	];
	test.each([
		["Yape a Doña Rosa", "rosa"],
		["yape a dona rosa del mercado", "rosa"],
		["Yape a Juan", "yape"],
		["Tambo", "tambo"],
		["TAMBO!", "tambo"],
		["Tambopata", undefined],
		["Mi tambo", "tambo"],
		["Rosa", undefined],
	])("«%s» follows %s", (concept, name) => {
		expect(ruleFor(concept, rules)?.name).toBe(name);
	});
});

describe("saving a rule", () => {
	test("keeps what is said, how it is noted and its envelope; saying it again changes it", async () => {
		const { asAna } = await people();
		const id = await asAna.add("  Yape a doña Rosa ", "needs", "Mercado");
		expect(await asAna.list()).toEqual([
			{
				id,
				match: "Yape a doña Rosa",
				key: "yape a dona rosa",
				note: "Mercado",
				envelope: "needs",
			},
		]);
		expect(await asAna.add("YAPE A DONA ROSA", "wants", "")).toBe(id);
		expect(await asAna.list()).toEqual([
			{ id, match: "YAPE A DONA ROSA", key: "yape a dona rosa", note: null, envelope: "wants" },
		]);
	});

	test.each([
		["nothing", ""],
		["only signs", "¿?!"],
		["more than 40 letters", "a".repeat(41)],
	])("with %s is rejected", async (_, match) => {
		const { asAna } = await people();
		await expect(asAna.add(match, "needs")).rejects.toThrow(/Revisa/);
		expect(await asAna.list()).toEqual([]);
	});

	test("Gratis keeps 2, and the 3rd fails on the server; the same one again does not count", async () => {
		const { asAna } = await people();
		await asAna.add("Tambo", "wants");
		await asAna.add("Starbucks", "wants");
		await asAna.add("tambo", "needs");
		await expect(asAna.add("Yape a doña Rosa", "needs", "Mercado")).rejects.toThrow(RULES_LIMIT);
		expect(await asAna.list()).toHaveLength(2);
	});

	test("after removing one there is room again", async () => {
		const { asAna } = await people();
		const tambo = await asAna.add("Tambo", "wants");
		await asAna.add("Starbucks", "wants");
		await asAna.remove(tambo);
		await asAna.add("Yape a doña Rosa", "needs", "Mercado");
		expect((await asAna.list()).map(({ match }) => match).sort()).toEqual([
			"Starbucks",
			"Yape a doña Rosa",
		]);
	});

	test("Plus keeps all of them, and when it ends they stay but no new one", async () => {
		const { t, ana, asAna } = await people();
		await subscribe(t, ana.userId);
		for (const match of ["Tambo", "Starbucks", "Rappi", "Cineplanet"])
			await asAna.add(match, "wants");
		await subscribe(t, ana.userId, { status: "canceled" });
		expect(await asAna.list()).toHaveLength(4);
		await expect(asAna.add("Oxxo", "wants")).rejects.toThrow(RULES_LIMIT);
		// Changing one already saved is not a new one.
		await asAna.add("Tambo", "needs");
	});

	test("each person has their own 2", async () => {
		const { asAna, asLuis } = await people();
		await asAna.add("Tambo", "wants");
		await asAna.add("Starbucks", "wants");
		await asLuis.add("Tambo", "needs");
		await asLuis.add("Starbucks", "needs");
		expect(await asAna.list()).toMatchObject([{ envelope: "wants" }, { envelope: "wants" }]);
	});

	test("needs a session", async () => {
		const t = harness();
		await expect(
			t.mutation(api.rules.add, { match: "Tambo", note: null, envelope: "wants" }),
		).rejects.toThrow();
		await expect(t.query(api.rules.list, {})).rejects.toThrow();
	});
});

describe("another person's rules", () => {
	test("are not listed, removed or changed", async () => {
		const { asAna, asLuis } = await people();
		const tambo = await asAna.add("Tambo", "wants");
		expect(await asLuis.list()).toEqual([]);
		await expect(asLuis.remove(tambo)).rejects.toThrow(/No encontramos/);
		await asLuis.add("Tambo", "needs", "Mercado");
		expect(await asAna.list()).toMatchObject([{ id: tambo, envelope: "wants", note: null }]);
	});

	test("never reach the interpreter", async () => {
		const { asAna, asLuis } = await people();
		await asLuis.add("Secreto de Luis", "needs", "Mercado");
		modelFinds({ type: "wants", amount: 20, note: "Secreto de Luis" });
		expect(await asAna.ask("secreto de luis 20")).toEqual({
			kind: "movements",
			movements: [
				{ kind: "spend", envelope: "wants", amountCents: 2_000, note: "Secreto de Luis" },
			],
		});
		expect(JSON.stringify(languageModel.doGenerateCalls[0]?.prompt)).not.toContain("Secreto");
	});
});

describe("interpreting with rules", () => {
	test("a phrase that says one gives it to confirm, and saves nothing", async () => {
		const { t, asAna } = await people();
		modelSaysRule({ match: " Yape a doña Rosa ", note: "Mercado", envelope: "needs" });
		expect(await asAna.ask("yape a doña rosa siempre es mercado")).toEqual({
			kind: "rule",
			rule: { match: "Yape a doña Rosa", note: "Mercado", envelope: "needs" },
		});
		expect(await asAna.list()).toEqual([]);
		expect(await t.run((ctx) => ctx.db.query("transactions").take(10))).toHaveLength(2);
	});

	test("one that names nothing is not a rule", async () => {
		const { asAna } = await people();
		modelSaysRule({ match: " ¡! ", note: "", envelope: "wants" });
		expect(await asAna.ask("siempre es gustos")).toEqual({ kind: "movements", movements: [] });
	});

	test("one too long is cut to what a rule keeps, and can be saved", async () => {
		const { asAna } = await people();
		modelSaysRule({ match: "Yape ".repeat(20), note: "Mercado ".repeat(10), envelope: "needs" });
		const reading = await asAna.ask("yape yape yape");
		if (reading.kind !== "rule") throw new Error(`It read ${reading.kind}`);
		expect(reading.rule.match.length).toBeLessThanOrEqual(40);
		expect(reading.rule.note?.length).toBeLessThanOrEqual(40);
		await asAna.add(reading.rule.match, reading.rule.envelope, reading.rule.note);
	});

	test("the prompt has the person's rules, so the model writes the concept as the rule says it", async () => {
		const { asAna } = await people();
		await asAna.add("Yape a doña Rosa", "needs", "Mercado");
		modelFinds();
		await asAna.ask("le yapié 20 a doña rosa");
		expect(JSON.stringify(languageModel.doGenerateCalls[0]?.prompt)).toContain("Yape a doña Rosa");
	});

	test("a rule chooses the envelope over what the model chose, and gives its name", async () => {
		const { asAna } = await people();
		await asAna.add("Yape a doña Rosa", "needs", "Mercado");
		await asAna.add("Tambo", "wants");
		// The model chose by the person's past movements, or by itself.
		modelFinds(
			{ type: "wants", amount: 20, note: "Yape a doña Rosa" },
			{ type: "needs", amount: 18, note: "Tambo" },
			{ type: "needs", amount: 4, note: "Pasaje" },
		);
		expect(await asAna.ask("yape a doña rosa 20, tambo 18 y pasaje 4")).toEqual({
			kind: "movements",
			movements: [
				{ kind: "spend", envelope: "needs", amountCents: 2_000, note: "Mercado" },
				// Without a name of its own, what was said stays.
				{ kind: "spend", envelope: "wants", amountCents: 1_800, note: "Tambo" },
				{ kind: "spend", envelope: "needs", amountCents: 400, note: "Pasaje" },
			],
		});
	});

	test("what the phrase says wins over the rule", async () => {
		const { asAna } = await people();
		await asAna.add("Tambo", "wants", "Bodega");
		modelFinds({ type: "needs", amount: 18, note: "Tambo", envelopeSaid: true });
		expect(await asAna.ask("tambo 18 en necesidades")).toEqual({
			kind: "movements",
			movements: [{ kind: "spend", envelope: "needs", amountCents: 1_800, note: "Tambo" }],
		});
	});

	test("does not touch savings or incomes", async () => {
		const { asAna } = await people();
		await asAna.add("Tambo", "wants", "Bodega");
		modelFinds(
			{ type: "savings", amount: 50, note: "Tambo" },
			{ type: "other", amount: 30, note: "Tambo" },
		);
		expect(await asAna.ask("guardé 50 del tambo y me pagaron 30 del tambo")).toEqual({
			kind: "movements",
			movements: [
				{ kind: "spend", envelope: "savings", amountCents: 5_000, note: "Tambo" },
				{ kind: "income", extra: "other", amountCents: 3_000, note: "Tambo" },
			],
		});
	});
});
