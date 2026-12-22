// Sobres and Ciclo de cobro, in Ajustes: both apply at once to the open cycle. What was already
// spent, moved or set aside stays, and no cent is lost, whatever the person chooses.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { splitIncome } from "../shared/format";
import {
	ana,
	expectItAddsUp,
	expectRefused,
	expectSplit,
	goTo,
	person,
	type Split,
	stored,
} from "./harness";

afterEach(() => {
	vi.useRealTimers();
});

const BEFORE: Split = { needs: 60, wants: 20, savings: 20 };
const MORE_SAVINGS: Split = { needs: 40, wants: 10, savings: 50 };
const LESS_SAVINGS: Split = { needs: 80, wants: 15, savings: 5 };

// Ana: S/ 500 at 60/20/20, so S/ 300, S/ 100 and S/ 100. Cycle from 20 Oct to 14 Nov.
describe("Sobres", () => {
	test("changing them moves at once what came in this cycle, and the next one keeps them", async () => {
		const who = await ana();
		await who.setSplit(MORE_SAVINGS);
		expect(await who.home()).toMatchObject({
			needsCents: 20_000,
			wantsCents: 5_000,
			savingsCents: 25_000,
			assigned: { needsCents: 20_000, wantsCents: 5_000, savingsCents: 25_000 },
			split: MORE_SAVINGS,
		});
		await expectItAddsUp(who);

		goTo("2026-11-15");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect(await who.home()).toMatchObject({ split: MORE_SAVINGS, startDate: "2026-11-15" });
		await expectItAddsUp(who);
	});

	test("changing them many times and going back leaves everything as it was", async () => {
		const who = await ana();
		await who.note(33_333);
		await who.spend(12_345);
		await who.save(4_000);
		const before = await stored(who);
		for (let savings = 0; savings <= 100; savings += 5) {
			const split = { needs: 100 - savings, wants: 0, savings };
			await who.setSplit(split);
			await expectSplit(who, split);
			await expectItAddsUp(who);
		}
		await who.setSplit(BEFORE);
		expect(await stored(who)).toEqual(before);
	});

	test("what was spent stays spent: its envelope can go below zero", async () => {
		const who = await ana();
		await who.spend(29_000);
		await who.setSplit({ needs: 10, wants: 70, savings: 20 });
		expect(await who.home()).toMatchObject({
			needsCents: 5_000 - 29_000,
			wantsCents: 35_000,
			savingsCents: 10_000,
			spent: { needsCents: 29_000, wantsCents: 0 },
		});
		await expectItAddsUp(who);
	});

	test("what was moved between Necesidades and Gustos stays moved", async () => {
		const who = await ana();
		await who.as.mutation(api.cycles.move, { to: "wants", amountCents: 5_000 });
		await who.setSplit(MORE_SAVINGS);
		expect(await who.home()).toMatchObject({ needsCents: 15_000, wantsCents: 10_000 });
		await expectItAddsUp(who);
	});

	test("a bigger income after it is split like the others", async () => {
		const who = await ana();
		await who.setSplit(MORE_SAVINGS);
		await who.note(100_001);
		await expectSplit(who, MORE_SAVINGS);
		await expectItAddsUp(who);
	});

	test("an Extra straight to Ahorro stays whole there", async () => {
		const who = await ana();
		const id = await who.note(10_000, { type: "bonus", toSavings: true });
		await who.setSplit({ needs: 100, wants: 0, savings: 0 });
		expect((await who.row(id))?.allocation?.savingsCents).toBe(10_000);
		expect(await who.home()).toMatchObject({ needsCents: 50_000, savingsCents: 10_000 });
		await expectItAddsUp(who);
	});

	test("the salary that waits for the next cycle starts with the new ones", async () => {
		const who = await ana();
		goTo("2026-11-13");
		const id = await who.note(250_000);
		await who.setSplit(MORE_SAVINGS);
		expect((await who.row(id))?.allocation).toEqual(splitIncome(250_000, MORE_SAVINGS));
		// It still waits: today only has the S/ 500.
		expect(await who.home()).toMatchObject({ needsCents: 20_000, wantsCents: 5_000 });

		goTo("2026-11-15");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect(await who.home()).toMatchObject({
			needsCents: 20_000 + 100_000,
			wantsCents: 5_000 + 25_000,
			savingsCents: 125_000,
		});
		await expectItAddsUp(who);
	});

	test("saving the same ones repairs an income that an old correction left in Necesidades", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		const before = await stored(who);
		await who.t.run(async (ctx) => {
			const cycle = before.cycles[0];
			if (!cycle) throw new Error("No cycle");
			const allocation = { needsCents: 10_000, wantsCents: 0, savingsCents: 0 };
			await ctx.db.patch("transactions", id, { allocation });
			const { needsCents, wantsCents, savingsCents } = cycle.envelopes;
			await ctx.db.patch("cycles", cycle._id, {
				envelopes: {
					needsCents: needsCents + 4_000,
					wantsCents: wantsCents - 2_000,
					savingsCents: savingsCents - 2_000,
				},
			});
		});
		await expectItAddsUp(who);
		await who.setSplit(BEFORE);
		expect(await stored(who)).toEqual(before);
	});

	describe("with money already set aside", () => {
		test("it stays in Ahorro, and only the rest is split between the other two", async () => {
			const who = await ana();
			await who.as.mutation(api.goals.add, { name: "Viaje", targetCents: 50_000 });
			const [goal] = (await who.as.query(api.goals.list, {})).goals;
			await who.save(10_000, goal?.id);
			await who.setSplit(LESS_SAVINGS);
			// S/ 400 at 80 to 15.
			expect(await who.home()).toMatchObject({
				needsCents: 33_685,
				wantsCents: 6_315,
				savingsCents: 0,
				split: LESS_SAVINGS,
			});
			expect((await who.as.query(api.goals.list, {})).goals[0]?.savedCents).toBe(10_000);
			await expectItAddsUp(who);

			await who.setSplit(BEFORE);
			expect(await who.home()).toMatchObject({
				needsCents: 30_000,
				wantsCents: 10_000,
				savingsCents: 0,
			});
		});

		test("when the new ones still cover it, they are followed to the cent", async () => {
			const who = await ana();
			await who.note(10_000);
			// 5 % of S/ 600.
			await who.save(3_000);
			await who.setSplit(LESS_SAVINGS);
			expect(await who.home()).toMatchObject({
				needsCents: 48_000,
				wantsCents: 9_000,
				savingsCents: 0,
			});
			await expectItAddsUp(who);
		});

		test("all of several incomes set aside, and then nothing for Ahorro", async () => {
			const who = await ana();
			for (const amount of [1, 2, 3, 99, 10_001, 77_777]) await who.note(amount);
			const { savingsCents } = await who.home();
			await who.save(savingsCents);
			await who.setSplit({ needs: 0, wants: 100, savings: 0 });
			expect(await who.home()).toMatchObject({ needsCents: 0, savingsCents: 0 });
			await expectItAddsUp(who);
		});

		test("more than one income has, it comes out of the next one, never of the salary that waits", async () => {
			const who = await ana();
			goTo("2026-11-13");
			const waiting = await who.note(250_000);
			const bonus = await who.note(400_000, { type: "bonus", toSavings: false });
			// S/ 900: the S/ 500 of the first income are not enough.
			await who.save(90_000);
			await who.setSplit({ needs: 75, wants: 25, savings: 0 });
			expect((await who.row(waiting))?.allocation).toEqual({
				needsCents: 187_500,
				wantsCents: 62_500,
				savingsCents: 0,
			});
			// S/ 400 of the bonus stay in Ahorro and the other S/ 3,600 are split.
			expect((await who.row(bonus))?.allocation).toEqual({
				needsCents: 270_000,
				wantsCents: 90_000,
				savingsCents: 40_000,
			});
			expect((await who.home()).savingsCents).toBe(0);
			await expectItAddsUp(who);
		});

		test("in a goal that was then deleted to spend it, no money appears twice", async () => {
			const who = await ana();
			await who.as.mutation(api.goals.add, { name: "Viaje", targetCents: 50_000 });
			const [goal] = (await who.as.query(api.goals.list, {})).goals;
			if (!goal) throw new Error("No goal");
			await who.save(10_000, goal.id);
			await who.as.mutation(api.goals.remove, { id: goal.id, to: "wants" });
			await who.setSplit(LESS_SAVINGS);
			await expectItAddsUp(who);
			const home = await who.home();
			expect(home.needsCents + home.wantsCents + home.savingsCents).toBe(50_000);
		});
	});

	test("only the open cycle changes: not the one before, and not another person", async () => {
		const who = await ana();
		const luis = await person(who.t, "luis@correo.com", "Luis");
		const luisBefore = await stored(luis);
		goTo("2026-11-15");
		await who.as.mutation(api.cycles.ensureOpen, {});
		const before = await stored(who);
		await who.setSplit(MORE_SAVINGS);
		const after = await stored(who);
		expect(after.movements).toEqual(before.movements);
		expect(after.cycles[0]).toEqual(before.cycles[0]);
		expect(await stored(luis)).toEqual(luisBefore);
	});

	test("two phones at once: one of them stays, whole", async () => {
		const who = await ana();
		const id = await who.note(10_000);
		await Promise.all([
			who.setSplit(MORE_SAVINGS),
			who.correct(id, 33_333),
			who.setSplit(LESS_SAVINGS),
		]);
		await expectSplit(who, (await who.home()).split);
		await expectItAddsUp(who);
	});

	test("with the app open past the end of the cycle, it is refused and nothing changes", async () => {
		const who = await ana();
		goTo("2026-11-15");
		await expectRefused(who, () => who.setSplit(MORE_SAVINGS), "No encontramos tu ciclo abierto.");
	});
});

describe("Ciclo de cobro", () => {
	test("from the 15th to the 28th, this cycle ends on the 27th and the next one starts on the 28th", async () => {
		const who = await ana();
		goTo("2026-11-05");
		const before = await who.home();
		expect(before).toMatchObject({ endDate: "2026-11-14", daysLeft: 10 });
		await who.setPayday(28);
		const after = await who.home();
		expect(after).toMatchObject({ endDate: "2026-11-27", daysLeft: 23 });
		// The same S/ 400 have to last longer.
		expect(after.leftCents).toBe(Math.floor(40_000 / 23));
		expect(after.assigned).toEqual(before.assigned);
		expect((await who.as.query(api.profiles.myProfile, {}))?.plan).toEqual({
			cadence: "monthly",
			cycleStartDay: 28,
			incomeCents: 150_000,
		});

		goTo("2026-11-28");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect(await who.home()).toMatchObject({ startDate: "2026-11-28", endDate: "2026-12-27" });
		await expectItAddsUp(who);
	});

	test("paid tomorrow, this cycle ends today and its money goes on", async () => {
		const who = await ana();
		await who.setPayday(21);
		expect(await who.home()).toMatchObject({ endDate: "2026-10-20", daysLeft: 1 });
		goTo("2026-10-21");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect(await who.home()).toMatchObject({
			startDate: "2026-10-21",
			endDate: "2026-11-20",
			needsCents: 30_000,
			wantsCents: 10_000,
		});
		expect((await who.as.query(api.goals.list, {})).freeCents).toBe(10_000);
		await expectItAddsUp(who);
	});

	test("choosing the wrong day and then the right one is the same as choosing it right", async () => {
		const who = await ana();
		goTo("2026-11-05");
		const before = await stored(who);
		for (const day of [28, 6, 30, 5, 15]) await who.setPayday(day);
		expect(await stored(who)).toEqual(before);
	});

	test("a salary waiting for a cycle that is now far away counts today", async () => {
		const who = await ana();
		goTo("2026-11-13");
		const id = await who.note(100_000);
		expect((await who.row(id))?.startsOn).toBe("2026-11-15");
		await who.setPayday(28);
		expect((await who.row(id))?.startsOn).toBeNull();
		expect(await who.home()).toMatchObject({
			needsCents: 30_000 + 60_000,
			wantsCents: 10_000 + 20_000,
			savingsCents: 10_000 + 20_000,
			endDate: "2026-11-27",
		});
		await expectItAddsUp(who);
	});

	test("a salary waiting for a cycle that moves one day keeps waiting", async () => {
		const who = await ana();
		goTo("2026-11-13");
		const id = await who.note(100_000);
		const { needsCents } = await who.home();
		await who.setPayday(16);
		expect((await who.row(id))?.startsOn).toBe("2026-11-16");
		expect((await who.home()).needsCents).toBe(needsCents);
		goTo("2026-11-16");
		await who.as.mutation(api.cycles.ensureOpen, {});
		expect((await who.home()).needsCents).toBe(30_000 + 60_000);
		await expectItAddsUp(who);
	});

	test("with the app open past the end of the cycle, it is refused and nothing changes", async () => {
		const who = await ana();
		goTo("2026-11-15");
		await expectRefused(who, () => who.setPayday(28), "No encontramos tu ciclo abierto.");
	});

	test("it does not touch another person", async () => {
		const who = await ana();
		const luis = await person(who.t, "luis@correo.com", "Luis");
		const before = await stored(luis);
		await who.setPayday(28);
		expect(await stored(luis)).toEqual(before);
	});
});
