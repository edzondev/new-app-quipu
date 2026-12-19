import { APICallError } from "ai";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { DAILY_LIMIT, NEED_PLUS, TOO_MANY_MOVEMENTS } from "../shared/messages";
import { type Harness, harness, onboardUser, subscribe, TODAY } from "./harness";
import { embeddingModel, languageModel, modelAsks, modelFinds, modelSays } from "./openai-mock";

beforeEach(() => {
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

type Person = Awaited<ReturnType<typeof onboardUser>>;

async function ana() {
	const t = harness();
	const person = await onboardUser(t, "ana@correo.com", "Ana");
	const ask = (text: string) => person.as.action(api.interpreter.interpret, { text });
	const read = async (text: string) => (await ask(text)).movements;
	return { t, person, read, ask };
}

const prompts = () =>
	languageModel.doGenerateCalls.map((call) => JSON.stringify(call.prompt.slice(1)));

describe("what the model answers", () => {
	test("becomes spends and incomes in cents, in the order said", async () => {
		const { read } = await ana();
		modelFinds(
			{ type: "income", amount: 2500, note: "Sueldo" },
			{ type: "needs", amount: 12.5, note: "Taxi" },
			{ type: "savings", amount: 1.15, note: "" },
			{ type: "bonus", amount: 300, note: "Bono" },
		);
		expect(await read("me pagaron 2500...")).toEqual([
			{ kind: "income", extra: null, amountCents: 250_000, note: "Sueldo" },
			{ kind: "spend", envelope: "needs", amountCents: 1_250, note: "Taxi" },
			{ kind: "spend", envelope: "savings", amountCents: 115, note: "" },
			{ kind: "income", extra: "bonus", amountCents: 30_000, note: "Bono" },
		]);
	});

	test.each([
		["a missing amount", null],
		["zero", 0],
		["a negative", -12],
		["three decimals", 12.345],
		["less than a céntimo", 0.001],
		["over S/ 1 000 000", 1_000_000.01],
	])("%s comes back incomplete, never as a number to save", async (_, amount) => {
		const { read } = await ana();
		modelFinds({ type: "needs", amount, note: "Taxi" });
		expect(await read("taxi")).toEqual([
			{ kind: "spend", envelope: "needs", amountCents: null, note: "Taxi" },
		]);
	});

	test("the biggest amount that can be saved is kept", async () => {
		const { read } = await ana();
		modelFinds({ type: "income", amount: 1_000_000, note: "Venta" });
		expect(await read("me pagaron un millón")).toMatchObject([{ amountCents: 100_000_000 }]);
	});

	test("a concept longer than a movement admits is cut, so it can be saved", async () => {
		const { read, person } = await ana();
		modelFinds({ type: "needs", amount: 12, note: `  ${"Taxi largo ".repeat(10)}` });
		const [movement] = await read("taxi 12");
		expect(movement?.note.length).toBeLessThanOrEqual(40);
		await person.as.mutation(api.transactions.addExpense, {
			amountCents: 1_200,
			envelope: "needs",
			note: movement?.note,
		});
	});

	test("a phrase that is not about money gives no movement", async () => {
		const { read } = await ana();
		modelFinds();
		expect(await read("hola qué tal")).toEqual([]);
	});

	test.each([
		["broken JSON", '{"movements":[{"type":"needs"'],
		["not JSON", "Claro, aquí tienes tus movimientos"],
		["an unknown type", '{"movements":[{"type":"constructor","amount":1,"note":""}]}'],
		["an amount as text", '{"movements":[{"type":"needs","amount":"12","note":"Taxi"}]}'],
		["a missing field", '{"movements":[{"type":"needs","note":"Taxi"}]}'],
		["no list", "{}"],
		[
			"one good movement and one bad",
			'{"movements":[{"type":"needs","amount":12,"note":"Taxi"},{"type":"needs","amount":8}]}',
		],
	])("%s is an error, not part of an answer", async (_, text) => {
		const { read } = await ana();
		modelSays(text);
		await expect(read("taxi 12")).rejects.toThrow();
	});
});

describe("interpreting", () => {
	const state = async (t: Harness, person: Person) => ({
		rows: await t.run((ctx) => ctx.db.query("transactions").take(100)),
		home: await person.as.query(api.balances.getHome, { today: TODAY }),
		scheduled: await t.run((ctx) => ctx.db.system.query("_scheduled_functions").take(10)),
	});

	test("saves nothing: no movement, no balance, nothing scheduled", async () => {
		const { t, person, read } = await ana();
		const before = await state(t, person);
		modelFinds({ type: "needs", amount: 12, note: "Taxi" });
		await read("taxi 12");
		expect(await state(t, person)).toEqual(before);
	});

	test.each([
		["nothing", ""],
		["only spaces", "   "],
		["more than 300 characters", "a".repeat(301)],
	])("%s is rejected without asking the model", async (_, text) => {
		const { read } = await ana();
		await expect(read(text)).rejects.toThrow(/Revisa/);
		expect(languageModel.doGenerateCalls).toHaveLength(0);
	});

	test("needs a session", async () => {
		const t = harness();
		modelFinds();
		await expect(t.action(api.interpreter.interpret, { text: "taxi 12" })).rejects.toThrow();
		expect(languageModel.doGenerateCalls).toHaveLength(0);
	});

	test("does not let OpenAI store the phrase, and does not pay for reasoning", async () => {
		const { read } = await ana();
		modelFinds();
		await read("taxi 12");
		expect(languageModel.doGenerateCalls[0]).toMatchObject({
			reasoning: "none",
			providerOptions: { openai: { store: false } },
		});
	});
});

describe("the limits", () => {
	test("the 21st phrase in a minute is rejected without asking the model", async () => {
		const { t, read } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		modelFinds();
		for (let i = 0; i < 20; i++) await read("taxi 12");
		await expect(read("taxi 12")).rejects.toThrow(/Vas muy rápido/);
		expect(languageModel.doGenerateCalls).toHaveLength(20);

		// Each person has their own limit, and a minute later it is free again.
		await luis.as.action(api.interpreter.interpret, { text: "taxi 12" });
		vi.advanceTimersByTime(61_000);
		await read("taxi 12");
		expect(languageModel.doGenerateCalls).toHaveLength(22);
	});

	test("search, Configuración and the phrases share it", async () => {
		const { person, read } = await ana();
		modelFinds();
		for (let i = 0; i < 19; i++) await read("taxi 12");
		await person.as.action(api.embeddings.search, { text: "taxi" });
		await expect(read("taxi 12")).rejects.toThrow(/Vas muy rápido/);
		await expect(
			person.as.action(api.interpreter.interpretSetup, { text: "gano 2500" }),
		).rejects.toThrow(/Vas muy rápido/);
		await expect(person.as.action(api.embeddings.search, { text: "taxi" })).rejects.toThrow(
			/Vas muy rápido/,
		);
	});

	test("300 phrases in a day are the most, and the next day it is free again", async () => {
		const { read } = await ana();
		modelFinds();
		for (let i = 0; i < 300; i++) {
			await read("taxi 12");
			vi.advanceTimersByTime(3_100);
		}
		// onboardUser leaves the clock at noon in Lima: the limit lasts until midnight, not a day.
		vi.setSystemTime(new Date("2026-10-21T04:59:59Z"));
		await expect(read("taxi 12")).rejects.toThrow(DAILY_LIMIT);
		vi.setSystemTime(new Date("2026-10-21T05:00:01Z"));
		await read("taxi 12");
		expect(languageModel.doGenerateCalls).toHaveLength(301);
	});

	test("the minute and the day say different things", async () => {
		const { read } = await ana();
		modelFinds();
		for (let i = 0; i < 20; i++) await read("taxi 12");
		const minute = read("taxi 12");
		await expect(minute).rejects.toThrow(/Vas muy rápido/);
		await expect(minute).rejects.not.toThrow(DAILY_LIMIT);
	});

	test("a phrase with more than 20 movements asks for it in parts", async () => {
		const { read } = await ana();
		const taxi = { type: "needs" as const, amount: 12, note: "Taxi" };
		modelFinds(...Array.from({ length: 20 }, () => taxi));
		expect(await read("veinte taxis")).toHaveLength(20);
		modelFinds(...Array.from({ length: 21 }, () => taxi));
		await expect(read("veintiún taxis")).rejects.toThrow(TOO_MANY_MOVEMENTS);
	});
});

describe("a question", () => {
	/** Ana with Quipu Plus: asking is Plus. */
	async function asker() {
		const found = await ana();
		await subscribe(found.t, found.person.userId);
		return found;
	}
	const spend = (person: Person, amountCents: number, note: string, date = TODAY) =>
		person.as.mutation(api.transactions.addMovements, {
			movements: [{ kind: "expense", envelope: "needs", amountCents, note, date }],
		});
	const taxi = {
		answerable: true,
		concepts: ["taxi", "Uber"],
		singular: "viaje",
		plural: "viajes",
	};

	test("adds up every spend of the open cycle in those concepts, week by week", async () => {
		const { t, person, ask } = await asker();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		// Day 22 of the cycle that began on 20 October: its fourth week.
		vi.setSystemTime(new Date("2026-11-10T17:00:00Z"));
		await spend(person, 1_000, "Taxi", "2026-10-20");
		// The last day of the first week, and the first of the second.
		await spend(person, 1_200, "TAXI", "2026-10-26");
		await spend(person, 1_500, "Uber", "2026-10-27");
		await spend(person, 2_000, "Taxi", "2026-11-10");
		await spend(person, 900, "Pasaje", "2026-11-10");
		await person.as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "saving", amountCents: 500, note: "Taxi" },
				{ kind: "income", amountCents: 5_000, note: "Taxi" },
			],
		});
		await spend(luis, 9_999, "Taxi", "2026-11-10");
		modelAsks(taxi);

		expect(await ask("cuánto gasté en taxi este mes")).toEqual({
			movements: [],
			answer: {
				totalCents: 5_700,
				count: 4,
				weeks: [2_200, 1_500, 0, 2_000],
				singular: "viaje",
				plural: "viajes",
			},
		});
	});

	test("about everything spent counts every spend, and no saving or income", async () => {
		const { person, ask } = await asker();
		await spend(person, 1_000, "Taxi");
		await spend(person, 1_500, "Menú");
		await person.as.mutation(api.transactions.addMovements, {
			movements: [
				{ kind: "saving", amountCents: 500, note: "Ahorro" },
				{ kind: "income", amountCents: 5_000, note: "Venta" },
			],
		});
		modelAsks({ answerable: true, concepts: null, singular: "gasto", plural: "gastos" });

		expect((await ask("cuánto gasté")).answer).toMatchObject({
			totalCents: 2_500,
			count: 2,
			weeks: [2_500],
		});
	});

	test("does not mind capitals or accents in a concept", async () => {
		const { person, ask } = await asker();
		await spend(person, 1_500, "Menú");
		modelAsks({ answerable: true, concepts: ["menu"], singular: "menú", plural: "menús" });
		expect((await ask("cuánto gasté en menu")).answer).toMatchObject({ totalCents: 1_500 });
	});

	test("answers zero when nothing was spent in it in this cycle", async () => {
		const { person, ask } = await asker();
		await spend(person, 1_000, "Taxi");
		vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
		await person.as.mutation(api.cycles.ensureOpen, {});
		modelAsks(taxi);

		expect((await ask("cuánto gasté en taxi")).answer).toMatchObject({
			totalCents: 0,
			count: 0,
			weeks: [0],
		});
	});

	test("about another time or another thing is not answered", async () => {
		const { ask } = await asker();
		modelAsks({ ...taxi, answerable: false });
		await expect(ask("cuánto gasté el mes pasado")).rejects.toThrow(
			"Por ahora solo respondo cuánto gastaste en este ciclo.",
		);
	});

	test("never comes with movements to save", async () => {
		const { ask } = await asker();
		modelSays(
			JSON.stringify({
				movements: [{ type: "needs", amount: 12, note: "Taxi" }],
				question: taxi,
			}),
		);
		expect((await ask("cuánto gasté en taxi")).movements).toEqual([]);
	});

	test("with an empty list of concepts counts every spend, like none", async () => {
		const { person, ask } = await asker();
		await spend(person, 1_000, "Taxi");
		await spend(person, 1_500, "Menú");
		modelAsks({ answerable: true, concepts: [], singular: "gasto", plural: "gastos" });
		expect((await ask("cuánto gasté")).answer).toMatchObject({ totalCents: 2_500, count: 2 });
	});

	test("without Plus is not answered, and says so before anything else", async () => {
		const { person, ask } = await ana();
		await spend(person, 1_000, "Taxi");
		modelAsks(taxi);
		await expect(ask("cuánto gasté en taxi")).rejects.toThrow(NEED_PLUS);
		modelAsks({ ...taxi, answerable: false });
		await expect(ask("cuánto gasté el mes pasado")).rejects.toThrow(NEED_PLUS);
		// Noting stays free.
		modelFinds({ type: "needs", amount: 12, note: "Taxi" });
		expect((await ask("taxi 12")).movements).toHaveLength(1);
	});

	test("with Plus that ended is not answered either", async () => {
		const { t, person, ask } = await ana();
		await subscribe(t, person.userId, { status: "canceled" });
		modelAsks(taxi);
		await expect(ask("cuánto gasté en taxi")).rejects.toThrow(NEED_PLUS);
	});

	test("without a word to count with, counts gastos", async () => {
		const { ask } = await asker();
		modelAsks({ ...taxi, singular: " ", plural: "" });
		expect((await ask("cuánto gasté en taxi")).answer).toMatchObject({
			singular: "gasto",
			plural: "gastos",
		});
	});
});

describe("the examples", () => {
	const spend = (person: Person, note: string, envelope: "needs" | "wants") =>
		person.as.mutation(api.transactions.addExpense, { amountCents: 777, envelope, note });

	test("are the person's own movements, with the envelope they chose and no amount", async () => {
		const { t, person, read } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		await spend(person, "Tambo", "needs");
		await spend(luis, "Secreto de Luis", "wants");
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		modelFinds();
		await read("Tambo");

		const [prompt] = prompts();
		expect(prompt).toContain("Tambo");
		expect(prompt).toContain("needs");
		expect(prompt).not.toContain("Secreto");
		expect(prompt).not.toContain("777");
	});

	test("are each concept once, so one noted many times leaves room for the others", async () => {
		const { t, person, read } = await ana();
		for (let i = 0; i < 10; i++) await spend(person, "Taxi", "needs");
		await spend(person, "Uber", "needs");
		await t.finishAllScheduledFunctions(vi.runAllTimers);
		modelFinds();
		await read("Taxi");

		const [prompt = ""] = prompts();
		expect(prompt.split("Taxi")).toHaveLength(3);
		expect(prompt).toContain("Uber");
	});

	test("failing to find them does not stop the interpretation, nor logs the phrase", async () => {
		const { read } = await ana();
		const log = vi.spyOn(console, "error");
		embeddingModel.doEmbed = async () => {
			throw new APICallError({
				message: "Incorrect API key provided",
				url: "https://api.openai.com/v1/embeddings",
				requestBodyValues: { input: ["psicólogo 80"] },
				statusCode: 401,
			});
		};
		modelFinds({ type: "needs", amount: 80, note: "Psicólogo" });
		expect(await read("psicólogo 80")).toHaveLength(1);
		expect(log).toHaveBeenCalledOnce();
		expect(JSON.stringify(log.mock.calls)).toContain("401");
		expect(JSON.stringify(log.mock.calls)).not.toContain("psicólogo");
	});
});

describe("Configuración", () => {
	const setup = (person: Person) =>
		person.as.action(api.interpreter.interpretSetup, { text: "gano 2500 y hoy tengo 800" });

	test.each([
		[
			{ income: 2500, today: 800 },
			{ incomeCents: 250_000, todayCents: 80_000 },
		],
		[
			{ income: 2500, today: 0 },
			{ incomeCents: 250_000, todayCents: 0 },
		],
		[
			{ income: 2500, today: null },
			{ incomeCents: 250_000, todayCents: null },
		],
		[
			{ income: 0, today: -5 },
			{ incomeCents: null, todayCents: null },
		],
	])("%o is read as %o", async (answer, amounts) => {
		const { person } = await ana();
		modelSays(JSON.stringify(answer));
		expect(await setup(person)).toEqual(amounts);
	});
});
