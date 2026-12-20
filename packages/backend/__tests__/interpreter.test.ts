import { APICallError } from "ai";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { FunctionArgs } from "convex/server";
import { api } from "../convex/_generated/api";
import {
	CANNOT_ANSWER,
	DAILY_LIMIT,
	MONTHLY_QUESTIONS,
	TOO_MANY_MOVEMENTS,
} from "../shared/messages";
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

function reader(person: Person) {
	const ask = (text: string, preview?: boolean) =>
		person.as.action(api.interpreter.interpret, { text, preview });
	/** The movements of a phrase that notes. */
	const read = async (text: string) => {
		const reading = await ask(text);
		if (reading.kind !== "movements") throw new Error(`It read ${reading.kind}`);
		return reading.movements;
	};
	/** The answer to a phrase that asks. */
	const answer = async (text: string) => {
		const reading = await ask(text);
		if (reading.kind !== "answer") throw new Error(`It read ${reading.kind}`);
		return reading.answer;
	};
	return { ask, read, answer };
}

async function ana() {
	const t = harness();
	const person = await onboardUser(t, "ana@correo.com", "Ana");
	return { t, person, ...reader(person) };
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

type Movements = FunctionArgs<typeof api.transactions.addMovements>["movements"];
const note = (person: Person, movements: Movements) =>
	person.as.mutation(api.transactions.addMovements, { movements });
const spend = (person: Person, amountCents: number, text: string, date = TODAY) =>
	note(person, [{ kind: "expense", envelope: "needs", amountCents, note: text, date }]);
const taxi = { concepts: ["taxi", "Uber"], singular: "viaje", plural: "viajes" };

describe("a question", () => {
	test("adds up every spend of the open cycle in those concepts, week by week", async () => {
		const { t, person, ask } = await ana();
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		// Day 22 of the cycle that began on 20 October: its fourth week.
		vi.setSystemTime(new Date("2026-11-10T17:00:00Z"));
		await spend(person, 1_000, "Taxi", "2026-10-20");
		// The last day of the first week, and the first of the second.
		await spend(person, 1_200, "TAXI", "2026-10-26");
		await spend(person, 1_500, "Uber", "2026-10-27");
		await spend(person, 2_000, "Taxi", "2026-11-10");
		await spend(person, 900, "Pasaje", "2026-11-10");
		await note(person, [
			{ kind: "saving", amountCents: 500, note: "Taxi" },
			{ kind: "income", amountCents: 5_000, note: "Taxi" },
		]);
		await spend(luis, 9_999, "Taxi", "2026-11-10");
		modelAsks(taxi);

		expect(await ask("cuánto gasté en taxi")).toEqual({
			kind: "answer",
			answer: {
				kind: "total",
				metric: "spent",
				envelope: null,
				period: "unsaid",
				from: "2026-10-20",
				to: "2026-11-10",
				totalCents: 5_700,
				count: 4,
				bars: [2_200, 1_500, 0, 2_000],
				byMonth: false,
				singular: "viaje",
				plural: "viajes",
			},
		});
	});

	test("about everything spent counts every spend, and no saving or income", async () => {
		const { person, answer } = await ana();
		await spend(person, 1_000, "Taxi");
		await spend(person, 1_500, "Menú");
		await note(person, [
			{ kind: "saving", amountCents: 500, note: "Ahorro" },
			{ kind: "income", amountCents: 5_000, note: "Venta" },
		]);
		modelAsks();
		expect(await answer("cuánto gasté")).toMatchObject({
			totalCents: 2_500,
			count: 2,
			bars: [2_500],
		});
	});

	test("does not mind capitals or accents in a concept", async () => {
		const { person, answer } = await ana();
		await spend(person, 1_500, "Menú");
		modelAsks({ concepts: ["menu"], singular: "menú", plural: "menús" });
		expect(await answer("cuánto gasté en menu")).toMatchObject({ totalCents: 1_500 });
	});

	test("answers zero when nothing was spent in it in this cycle", async () => {
		const { person, answer } = await ana();
		await spend(person, 1_000, "Taxi");
		vi.setSystemTime(new Date("2026-11-15T17:00:00Z"));
		await person.as.mutation(api.cycles.ensureOpen, {});
		modelAsks(taxi);
		expect(await answer("cuánto gasté en taxi")).toMatchObject({
			totalCents: 0,
			count: 0,
			bars: [0],
		});
	});

	test("never comes with movements to save", async () => {
		const { ask } = await ana();
		modelSays(
			JSON.stringify({
				movements: [{ type: "needs", amount: 12, note: "Taxi", envelopeSaid: false }],
				question: {
					metric: "spent",
					envelope: null,
					period: "unsaid",
					from: null,
					to: null,
					...taxi,
				},
				rule: null,
			}),
		);
		expect(await ask("cuánto gasté en taxi")).toMatchObject({ kind: "answer" });
	});

	test("with an empty list of concepts counts every spend, like none", async () => {
		const { person, answer } = await ana();
		await spend(person, 1_000, "Taxi");
		await spend(person, 1_500, "Menú");
		modelAsks({ concepts: [] });
		expect(await answer("cuánto gasté")).toMatchObject({ totalCents: 2_500, count: 2 });
	});

	test.each([
		["spent", "gasto", "gastos"],
		["income", "ingreso", "ingresos"],
		["saved", "ahorro", "ahorros"],
	] as const)("about %s without a word to count with, counts %s", async (metric, one, many) => {
		const { answer } = await ana();
		modelAsks({ metric, singular: " ", plural: "" });
		expect(await answer("cuánto")).toMatchObject({ singular: one, plural: many });
	});

	test("about something its movements cannot answer says so", async () => {
		const { ask } = await ana();
		modelAsks({ metric: "unsupported" });
		await expect(ask("cuánto voy a gastar en diciembre")).rejects.toThrow(CANNOT_ANSWER);
	});
});

/**
 * Ana's first cycle, from 20 October to 14 November, closed, and the second, open on Friday 20
 * November. Luis notes the same days, and none of his counts for her.
 */
async function twoCycles() {
	const found = await ana();
	const { t, person } = found;
	const luis = await onboardUser(t, "luis@correo.com", "Luis");
	vi.setSystemTime(new Date("2026-11-10T17:00:00Z"));
	await note(person, [
		{ kind: "expense", envelope: "needs", amountCents: 1_000, note: "Taxi", date: "2026-10-20" },
		{ kind: "expense", envelope: "wants", amountCents: 2_000, note: "Cine", date: "2026-10-31" },
		{ kind: "expense", envelope: "needs", amountCents: 4_000, note: "Menú", date: "2026-11-01" },
		{ kind: "saving", amountCents: 500, date: "2026-11-10" },
		{ kind: "income", amountCents: 5_000, note: "Venta", date: "2026-11-10" },
	]);
	await note(luis, [
		{ kind: "expense", envelope: "wants", amountCents: 9_999, note: "Cine", date: "2026-10-31" },
		{ kind: "saving", amountCents: 999, date: "2026-11-10" },
		{ kind: "income", amountCents: 9_999, note: "Venta", date: "2026-11-10" },
	]);
	vi.setSystemTime(new Date("2026-11-20T17:00:00Z"));
	await person.as.mutation(api.cycles.ensureOpen, {});
	await luis.as.mutation(api.cycles.ensureOpen, {});
	await note(person, [
		{ kind: "expense", envelope: "needs", amountCents: 800, note: "Taxi", date: "2026-11-15" },
		{ kind: "expense", envelope: "wants", amountCents: 300, note: "Café", date: "2026-11-20" },
		{ kind: "income", amountCents: 7_000, note: "Cachuelo", date: "2026-11-18" },
	]);
	return found;
}

const day = (
	dayOfMonth: number | null,
	month: number | null = null,
	year: number | null = null,
) => ({
	day: dayOfMonth,
	month,
	year,
});

describe("the time it asks about", () => {
	test.each([
		["previous_cycle", null, null, "2026-10-20", "2026-11-14", 7_000, [1_000, 6_000, 0, 0]],
		["current_cycle", null, null, "2026-11-15", "2026-11-20", 1_100, [1_100]],
		["unsaid", null, null, "2026-11-15", "2026-11-20", 1_100, [1_100]],
		["last_month", null, null, "2026-10-01", "2026-10-31", 3_000, [0, 0, 1_000, 0, 2_000]],
		["this_month", null, null, "2026-11-01", "2026-11-20", 5_100, [4_000, 0, 1_100]],
		["last_week", null, null, "2026-11-09", "2026-11-15", 800, [800]],
		["this_week", null, null, "2026-11-16", "2026-11-20", 300, [300]],
		["today", null, null, "2026-11-20", "2026-11-20", 300, [300]],
		["yesterday", null, null, "2026-11-19", "2026-11-19", 0, [0]],
		["range", day(1, 11), day(15, 11), "2026-11-01", "2026-11-15", 4_800, [4_000, 0, 800]],
		// With their year, said backwards, they are the same days.
		[
			"range",
			day(15, 11, 2026),
			day(1, 11, 2026),
			"2026-11-01",
			"2026-11-15",
			4_800,
			[4_000, 0, 800],
		],
		// Without it, the end is the first such day after the start.
		["range", day(20, 12), day(5, 1), "2025-12-20", "2026-01-05", 0, [0, 0, 0]],
		["range", day(25), day(5), "2026-10-25", "2026-11-05", 6_000, [2_000, 4_000]],
		// Up to today: the days to come have nothing yet.
		["range", day(15, 11), day(30, 11), "2026-11-15", "2026-11-20", 1_100, [1_100]],
		// A month by its name.
		["range", day(null, 10), null, "2026-10-01", "2026-10-31", 3_000, [0, 0, 1_000, 0, 2_000]],
		// A day that has not come this year is last year's.
		["range", day(25, 11), null, "2025-11-25", "2025-11-25", 0, [0]],
		["since", day(31, 10), null, "2026-10-31", "2026-11-20", 7_100, [6_000, 0, 1_100]],
		// «El 31» of a month that has no 31st is the one before's.
		["range", day(31), null, "2026-10-31", "2026-10-31", 2_000, [2_000]],
	] as const)(
		"%s from %o to %o is from %s to %s",
		async (period, from, to, start, end, total, bars) => {
			const { answer } = await twoCycles();
			modelAsks({ period, from, to });
			expect(await answer("cuánto gasté")).toMatchObject({
				period,
				from: start,
				to: end,
				totalCents: total,
				bars,
				byMonth: false,
			});
		},
	);

	test("longer than 62 days, it goes month by month", async () => {
		const { answer } = await twoCycles();
		modelAsks({ period: "since", from: day(1, 9) });
		expect(await answer("cuánto gasté desde septiembre")).toMatchObject({
			from: "2026-09-01",
			to: "2026-11-20",
			totalCents: 8_100,
			count: 5,
			bars: [0, 3_000, 5_100],
			byMonth: true,
		});
	});

	test.each([
		["a day that does not exist", "range", day(30, 2), null],
		["a day still to come", "range", day(25, 11, 2026), day(30, 11, 2026)],
		["more than a year", "range", day(1, 1, 2025), day(20, 11, 2026)],
		["a range without its start", "range", null, day(15, 11)],
		["since nothing", "since", null, null],
		["a month that does not exist", "range", day(null, 13), null],
		["a day that is not whole", "range", day(1.5, 11), null],
	] as const)("%s is not answered", async (_, period, from, to) => {
		const { ask } = await twoCycles();
		modelAsks({ period, from, to });
		await expect(ask("cuánto gasté")).rejects.toThrow(CANNOT_ANSWER);
	});

	test("the cycle before the first one is not answered", async () => {
		const { ask } = await ana();
		modelAsks({ period: "previous_cycle" });
		await expect(ask("cuánto gasté el ciclo anterior")).rejects.toThrow(CANNOT_ANSWER);
	});
});

describe("what it asks about", () => {
	test("an envelope counts only its spends", async () => {
		const { answer } = await twoCycles();
		modelAsks({ envelope: "wants", period: "previous_cycle" });
		expect(await answer("cuánto gasté en gustos el ciclo anterior")).toMatchObject({
			envelope: "wants",
			totalCents: 2_000,
			count: 1,
		});
		modelAsks({ envelope: "needs", period: "this_month" });
		expect(await answer("cuánto gasté en necesidades este mes")).toMatchObject({
			envelope: "needs",
			totalCents: 4_800,
			count: 2,
		});
	});

	test("the incomes count every income, and an envelope does not change them", async () => {
		const { answer } = await twoCycles();
		modelAsks({ metric: "income", period: "previous_cycle", singular: "", plural: "" });
		expect(await answer("cuánto me entró el ciclo anterior")).toMatchObject({
			metric: "income",
			// What Ana had when she began, and the sale.
			totalCents: 55_000,
			count: 2,
			singular: "ingreso",
			plural: "ingresos",
		});
		modelAsks({ metric: "income", envelope: "wants", period: "this_month" });
		expect(await answer("cuánto me entró este mes")).toMatchObject({
			envelope: null,
			totalCents: 12_000,
			count: 2,
		});
	});

	test("the savings count what was set aside, also what was left in Ahorro when the cycle closed", async () => {
		const { answer } = await twoCycles();
		modelAsks({ metric: "saved", period: "previous_cycle" });
		// S/ 100 of Ahorro, S/ 10 of the sale, less the S/ 5 set aside: S/ 105 left when it closed.
		expect(await answer("cuánto ahorré el ciclo anterior")).toMatchObject({
			metric: "saved",
			totalCents: 11_000,
			count: 2,
			bars: [0, 0, 0, 11_000],
		});
	});

	test("«cuánto me queda» is what Inicio shows", async () => {
		const { person, answer } = await twoCycles();
		const home = await person.as.query(api.balances.getHome, { today: "2026-11-20" });
		modelAsks({ metric: "left", period: "last_month" });
		expect(await answer("cuánto me queda")).toEqual({
			kind: "left",
			needsCents: home.needsCents,
			wantsCents: home.wantsCents,
			spent: home.spent,
			day: 6,
			daysLeft: 25,
		});
	});
});

describe("the 3 questions a month of Quipu Gratis", () => {
	test("the 4th fails on the server; Plus has no limit", async () => {
		const { t, person, answer } = await ana();
		modelAsks();
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
		// Noting stays free.
		modelFinds({ type: "needs", amount: 12, note: "Taxi" });
		await spend(person, 1_200, "Taxi");

		await subscribe(t, person.userId);
		modelAsks();
		for (let i = 0; i < 5; i++) await answer("cuánto gasté");
	});

	test("only an answered one counts: not one it cannot answer, nor one read while typing", async () => {
		const { ask, answer } = await ana();
		modelAsks({ metric: "unsupported" });
		await expect(ask("cuánto gastaré")).rejects.toThrow(CANNOT_ANSWER);
		modelAsks({ period: "range", from: day(30, 2) });
		await expect(ask("cuánto gasté el 30 de febrero")).rejects.toThrow(CANNOT_ANSWER);
		modelAsks();
		for (let i = 0; i < 5; i++)
			expect(await ask("cuánto gasté", true)).toEqual({ kind: "question" });
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
	});

	test("«cuánto me queda» counts too", async () => {
		const { answer } = await ana();
		modelAsks({ metric: "left" });
		for (let i = 0; i < 3; i++) await answer("cuánto me queda");
		await expect(answer("cuánto me queda")).rejects.toThrow(MONTHLY_QUESTIONS);
	});

	test("come back on the 1st at midnight in Lima", async () => {
		const { answer } = await ana();
		modelAsks();
		vi.setSystemTime(new Date("2026-10-31T17:00:00Z"));
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		vi.setSystemTime(new Date("2026-11-01T04:59:00Z"));
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
		vi.setSystemTime(new Date("2026-11-01T05:00:30Z"));
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
	});

	test("are each person's own", async () => {
		const { t, answer } = await ana();
		const luis = reader(await onboardUser(t, "luis@correo.com", "Luis"));
		modelAsks();
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
		for (let i = 0; i < 3; i++) await luis.answer("cuánto gasté");
	});

	test("with Plus that ended, they are 3 again", async () => {
		const { t, person, answer } = await ana();
		await subscribe(t, person.userId, { status: "canceled" });
		modelAsks();
		for (let i = 0; i < 3; i++) await answer("cuánto gasté");
		await expect(answer("cuánto gasté")).rejects.toThrow(MONTHLY_QUESTIONS);
	});
});

describe("Escribir", () => {
	test("reads a question while typing without answering it, and answers it with «Preguntar»", async () => {
		const { t, person, ask } = await ana();
		await spend(person, 1_000, "Taxi");
		const before = await t.run((ctx) => ctx.db.query("transactions").take(10));
		modelAsks(taxi);
		expect(await ask("cuánto gasté en taxi", true)).toEqual({ kind: "question" });
		expect(await t.run((ctx) => ctx.db.query("transactions").take(10))).toEqual(before);
		expect(await ask("cuánto gasté en taxi")).toMatchObject({
			kind: "answer",
			answer: { totalCents: 1_000, count: 1 },
		});
	});

	test("reads movements as when they are said", async () => {
		const { ask } = await ana();
		modelFinds({ type: "needs", amount: 12, note: "Taxi" });
		expect(await ask("taxi 12", true)).toEqual({
			kind: "movements",
			movements: [{ kind: "spend", envelope: "needs", amountCents: 1_200, note: "Taxi" }],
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
