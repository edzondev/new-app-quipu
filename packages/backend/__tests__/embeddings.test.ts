import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { type Harness, harness, onboardUser, TODAY } from "./harness";
import { embeddingModel, embeddingsFail, resetOpenAI, vectorOf } from "./openai-mock";

// What a failed generation logs stays out of the test output, and can be checked.
beforeEach(() => {
	vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

type Person = Awaited<ReturnType<typeof onboardUser>>;

const finish = (t: Harness) => t.finishAllScheduledFunctions(vi.runAllTimers);
const vectors = (t: Harness) => t.run((ctx) => ctx.db.query("transactionEmbeddings").take(100));
const home = (person: Person) => person.as.query(api.balances.getHome, { today: TODAY });

async function spend(
	person: Person,
	note: string | undefined,
	envelope: "needs" | "wants" = "needs",
) {
	await person.as.mutation(api.transactions.addExpense, { amountCents: 1_200, envelope, note });
	const { rows } = await person.as.query(api.transactions.list, { today: TODAY });
	const [row] = rows;
	if (!row) throw new Error("The expense was not saved");
	return row.id;
}

describe("saving a movement", () => {
	test("ends before OpenAI is called, and the vector comes after", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");

		expect(embeddingModel.doEmbedCalls).toHaveLength(0);
		expect(await vectors(t)).toEqual([]);

		await finish(t);
		expect(await vectors(t)).toMatchObject([
			{ transactionId: id, userId: ana.userId, embedding: vectorOf("Taxi") },
		]);
	});

	test("stays saved, with its balance, when OpenAI fails", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const before = await home(ana);
		embeddingsFail();
		await spend(ana, "Taxi");
		await finish(t);

		const { rows } = await ana.as.query(api.transactions.list, { today: TODAY });
		expect(rows[0]).toMatchObject({ note: "Taxi", amountCents: 1_200 });
		expect((await home(ana)).needsCents).toBe(before.needsCents - 1_200);
		expect(await vectors(t)).toEqual([]);
	});

	test("without a concept there is nothing to embed", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		await spend(ana, undefined);
		await spend(ana, "   ");
		await finish(t);
		expect(embeddingModel.doEmbedCalls).toHaveLength(0);
	});

	test("incomes and savings get their vector too", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		await ana.as.mutation(api.transactions.addIncome, { amountCents: 5_000, note: "Sueldo" });
		await ana.as.mutation(api.transactions.addSaving, { amountCents: 1_000, note: "Viaje" });
		await finish(t);
		expect((await vectors(t)).map((row) => row.embedding)).toEqual([
			vectorOf("Sueldo"),
			vectorOf("Viaje"),
		]);
	});
});

describe("editing a movement", () => {
	const edit = (person: Person, id: Awaited<ReturnType<typeof spend>>, note?: string) =>
		person.as.mutation(api.transactions.updateExpense, {
			id,
			amountCents: 1_200,
			envelope: "needs",
			note,
		});

	test("replaces its vector instead of adding another one", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await finish(t);
		await edit(ana, id, "Cine");
		await finish(t);
		expect(await vectors(t)).toMatchObject([{ transactionId: id, embedding: vectorOf("Cine") }]);
	});

	test("when OpenAI fails it has no vector, instead of the one of the old concept", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await finish(t);
		embeddingsFail();
		await edit(ana, id, "Cine");
		await finish(t);
		expect(await vectors(t)).toEqual([]);
	});

	test("correcting only the amount keeps the vector and asks for no other", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await finish(t);
		const before = await vectors(t);
		expect(before).toHaveLength(1);
		embeddingsFail();
		await ana.as.mutation(api.transactions.updateExpense, {
			id,
			amountCents: 1_500,
			envelope: "wants",
			note: "Taxi",
		});
		await finish(t);
		expect(await vectors(t)).toEqual(before);
	});

	test("correcting only the amount makes the vector that was missing", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		embeddingsFail();
		const id = await spend(ana, "Taxi");
		await finish(t);
		resetOpenAI();
		await edit(ana, id, "Taxi");
		await finish(t);
		expect(await vectors(t)).toMatchObject([{ transactionId: id, embedding: vectorOf("Taxi") }]);
	});

	test("removing the concept removes the vector", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await finish(t);
		await edit(ana, id, undefined);
		await finish(t);
		expect(await vectors(t)).toEqual([]);
	});

	test("the answer for the old concept, arriving late, is not saved", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await edit(ana, id, "Cine");
		await finish(t);
		await t.mutation(internal.embeddings.save, {
			transactionId: id,
			note: "Taxi",
			embedding: vectorOf("Taxi"),
		});
		expect(await vectors(t)).toMatchObject([{ embedding: vectorOf("Cine") }]);
	});

	test("two answers for the same concept leave one vector", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await edit(ana, id, "Taxi");
		await finish(t);
		expect(await vectors(t)).toHaveLength(1);
	});
});

describe("deleting", () => {
	test("a movement takes its vector with it", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await finish(t);
		await ana.as.mutation(api.transactions.deleteExpense, { id });
		expect(await vectors(t)).toEqual([]);
	});

	test("a movement while its vector is being made leaves none behind", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const id = await spend(ana, "Taxi");
		await ana.as.mutation(api.transactions.deleteExpense, { id });
		await finish(t);
		expect(await vectors(t)).toEqual([]);
	});

	test("the concept stays in no scheduled function, which outlive the account", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		await spend(ana, "Psicólogo");
		const jobs = await t.run((ctx) => ctx.db.system.query("_scheduled_functions").take(5));
		expect(jobs).toHaveLength(1);
		expect(JSON.stringify(jobs)).not.toContain("Psicólogo");
	});

	test("the account takes only its own vectors, beyond one batch", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const mine = await spend(ana, "Taxi");
		await spend(luis, "Taxi");
		await finish(t);
		await t.run(async (ctx) => {
			for (let i = 0; i < 250; i++)
				await ctx.db.insert("transactionEmbeddings", {
					transactionId: mine,
					userId: ana.userId,
					embedding: [1],
				});
		});
		await ana.as.action(api.accountDeletion.deleteAccount, {});
		await finish(t);
		const left = await t.run((ctx) => ctx.db.query("transactionEmbeddings").take(500));
		expect(left.map((row) => row.userId)).toEqual([luis.userId]);
		expect(await t.run((ctx) => ctx.db.query("profiles").take(10))).toHaveLength(1);
	});
});

describe("search", () => {
	test("gives the closest movements first", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		await spend(ana, "Cine", "wants");
		await spend(ana, "Taxi");
		await finish(t);
		const found = await ana.as.action(api.embeddings.search, { text: "  Taxi " });
		expect(found[0]).toMatchObject({ note: "Taxi", envelope: "needs", amountCents: 1_200 });
	});

	test("never gives another person's movement, even with the same concept", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const mine = await spend(ana, "Taxi");
		await spend(luis, "Taxi");
		await finish(t);
		const found = await ana.as.action(api.embeddings.search, { text: "Taxi" });
		expect(found.map((row) => row.id)).toEqual([mine]);
	});

	test("what others noted does not take the place of the person's own movements", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const mine = await spend(ana, "Cine");
		for (let i = 0; i < 25; i++) await spend(luis, "Taxi");
		await finish(t);
		const found = await ana.as.action(api.embeddings.search, { text: "Taxi" });
		expect(found.map((row) => row.id)).toEqual([mine]);
	});

	test("a vector with another person's id does not open the movement", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		const theirs = await spend(luis, "Taxi");
		await finish(t);
		await t.run(async (ctx) => {
			await ctx.db.insert("transactionEmbeddings", {
				transactionId: theirs,
				userId: ana.userId,
				embedding: vectorOf("Taxi"),
			});
		});
		expect(await ana.as.action(api.embeddings.search, { text: "Taxi" })).toEqual([]);
	});

	test("needs a session and a text of 1 to 300 characters", async () => {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		await expect(t.action(api.embeddings.search, { text: "Taxi" })).rejects.toThrow();
		for (const text of ["", "   ", "a".repeat(301)])
			await expect(ana.as.action(api.embeddings.search, { text })).rejects.toThrow(/Revisa/);
		expect(embeddingModel.doEmbedCalls).toHaveLength(0);
	});
});

describe("the backfill", () => {
	const backfill = async (t: Harness) => {
		await t.action(internal.embeddings.backfill, {});
		await finish(t);
	};
	const embedded = () => embeddingModel.doEmbedCalls.flatMap((call) => call.values);

	/** Every movement with a concept has one vector, of that concept, of its owner; the rest none. */
	async function expectOneVectorEach(t: Harness) {
		const rows = await t.run((ctx) => ctx.db.query("transactions").take(1_000));
		const all = await t.run((ctx) => ctx.db.query("transactionEmbeddings").take(1_000));
		for (const row of rows) {
			const mine = all.filter((vector) => vector.transactionId === row._id);
			if (!row.note) expect(mine).toEqual([]);
			else expect(mine).toMatchObject([{ userId: row.userId, embedding: vectorOf(row.note) }]);
		}
		expect(all.every((vector) => rows.some((row) => row._id === vector.transactionId))).toBe(true);
		return all.length;
	}

	/** Ana's and Luis's movements of before search existed: none has a vector. */
	async function oldMovements() {
		const t = harness();
		const ana = await onboardUser(t, "ana@correo.com", "Ana");
		const luis = await onboardUser(t, "luis@correo.com", "Luis");
		embeddingsFail();
		await spend(ana, "Taxi");
		await spend(luis, "Cine", "wants");
		await spend(ana, undefined);
		await finish(t);
		resetOpenAI();
		await spend(ana, "Menú");
		await finish(t);
		embeddingModel.doEmbedCalls.length = 0;
		return { t, ana, luis };
	}

	test("makes only the vectors that are missing, each for the movement's owner", async () => {
		const { t } = await oldMovements();
		await backfill(t);
		expect(embedded()).toContain("Taxi");
		expect(embedded()).toContain("Cine");
		expect(embedded()).not.toContain("Menú");
		await expectOneVectorEach(t);
	});

	test("run again, it makes nothing and leaves the same vectors", async () => {
		const { t } = await oldMovements();
		await backfill(t);
		const before = await vectors(t);
		embeddingModel.doEmbedCalls.length = 0;
		await backfill(t);
		expect(embeddingModel.doEmbedCalls).toHaveLength(0);
		expect(await vectors(t)).toEqual(before);
	});

	test("goes page by page, at most 100 to OpenAI at once, and keeps no concept in what it schedules", async () => {
		const { t, ana } = await oldMovements();
		await t.run(async (ctx) => {
			const [row] = await ctx.db.query("transactions").take(1);
			if (!row) throw new Error("No movement to copy");
			const { _id, _creationTime, ...fields } = row;
			for (let i = 0; i < 230; i++)
				await ctx.db.insert("transactions", { ...fields, userId: ana.userId, note: `Pan ${i}` });
		});
		await t.action(internal.embeddings.backfill, {});
		const scheduled = (
			await t.run((ctx) => ctx.db.system.query("_scheduled_functions").take(100))
		).filter((run) => run.state.kind === "pending");
		expect(scheduled).toMatchObject([{ name: expect.stringContaining("backfill") }]);
		expect(JSON.stringify(scheduled)).not.toContain("Pan");
		await finish(t);

		expect(embeddingModel.doEmbedCalls.length).toBeGreaterThanOrEqual(3);
		for (const call of embeddingModel.doEmbedCalls)
			expect(call.values.length).toBeLessThanOrEqual(100);
		expect(await expectOneVectorEach(t)).toBeGreaterThan(230);
	});

	test("a movement deleted or edited while its vector is made gets none, and the rest are saved", async () => {
		const { t, ana } = await oldMovements();
		const gone = await spend(ana, "Pasaje");
		const edited = await spend(ana, "Cine");
		const kept = await spend(ana, "Café");
		await finish(t);
		await t.run(async (ctx) => {
			for (const id of [gone, edited, kept]) {
				const vector = await ctx.db
					.query("transactionEmbeddings")
					.withIndex("by_transactionId", (q) => q.eq("transactionId", id))
					.unique();
				if (vector) await ctx.db.delete("transactionEmbeddings", vector._id);
			}
		});
		await ana.as.mutation(api.transactions.deleteExpense, { id: gone });
		await ana.as.mutation(api.transactions.updateExpense, {
			id: edited,
			amountCents: 1_200,
			envelope: "wants",
			note: "Teatro",
		});
		await finish(t);
		const before = await vectors(t);

		await t.mutation(internal.embeddings.saveMany, {
			vectors: [
				{ transactionId: gone, note: "Pasaje", embedding: vectorOf("Pasaje") },
				{ transactionId: edited, note: "Cine", embedding: vectorOf("Cine") },
				{ transactionId: kept, note: "Café", embedding: vectorOf("Café") },
			],
		});
		const after = await vectors(t);
		expect(after.filter((row) => row.transactionId === gone)).toEqual([]);
		expect(after.filter((row) => row.transactionId === edited)).toMatchObject([
			{ embedding: vectorOf("Teatro") },
		]);
		expect(after.filter((row) => row.transactionId === kept)).toMatchObject([
			{ userId: ana.userId, embedding: vectorOf("Café") },
		]);
		expect(after).toHaveLength(before.length + 1);
	});

	test("when OpenAI fails it saves nothing half, and the next run does it all", async () => {
		const { t } = await oldMovements();
		const before = await vectors(t);
		embeddingsFail();
		await expect(t.action(internal.embeddings.backfill, {})).rejects.toThrow();
		expect(await vectors(t)).toEqual(before);
		resetOpenAI();
		await backfill(t);
		await expectOneVectorEach(t);
	});
});
