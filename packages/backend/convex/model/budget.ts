import { addAmounts, getDailyBudget } from "../../shared/budget";
import { daysBetween } from "../../shared/dates";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
export async function getDayBudget(ctx: QueryCtx, cycle: Doc<"cycles">, today: string) {
	let assigned = {
		needsCents: Math.max(0, cycle.carryIn.needsCents),
		wantsCents: Math.max(0, cycle.carryIn.wantsCents),
		savingsCents: 0,
	};
	let spentTodayCents = 0;
	for await (const row of ctx.db
		.query("transactions")
		.withIndex("by_cycleId", (q) => q.eq("cycleId", cycle._id))) {
		if (row.kind === "income" && !row.forNextCycle) assigned = addAmounts(assigned, row.allocation);
		if (row.kind === "expense" && row.date === today) spentTodayCents += row.amountCents;
	}
	const daysLeft = daysBetween(today, cycle.endDate) + 1;
	const { leftCents } = getDailyBudget({
		daysLeft,
		spentTodayCents,
		freeCents: cycle.envelopes.needsCents + cycle.envelopes.wantsCents,
	});
	return { ...cycle.envelopes, assigned, daysLeft, leftCents };
}
