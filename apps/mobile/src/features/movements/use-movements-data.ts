import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import type { Space } from "@/features/household/space";

/** Movimientos' data: opens today's cycle, then the rows and what its sheets need. */
export function useMovementsData(space: Space, today: string) {
	useEnsureOpen(space, today);
	const [{ data: list }, { data: goals }, { data: household }, { data: fund }, { data: home }] =
		useSuspenseQueries({
			queries: [
				queryOptions(convexQuery(api.transactions.list, { space, today })),
				queryOptions(convexQuery(api.goals.list, { space })),
				// An aporte is changed with the household's Plus, so its rows need it.
				queryOptions(convexQuery(api.household.get, {})),
				// Editing an ahorro or a retiro needs the fund and the Ahorro: the sheet opens filled.
				queryOptions(convexQuery(api.goals.fund, { space, today })),
				queryOptions(convexQuery(api.balances.getHome, { space, today })),
			],
		});

	return { list, goals, household, fund, home };
}
