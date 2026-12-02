import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import type { Space } from "@/features/household/space";

/** Opens today's cycle, then reads the fund, the goals and the cycle's Ahorro in one go. */
export function useSavingsData(space: Space, today: string) {
	useEnsureOpen(space, today);
	const [{ data: fund }, { data: goals }, { data: home }] = useSuspenseQueries({
		queries: [
			queryOptions(convexQuery(api.goals.fund, { space, today })),
			queryOptions(convexQuery(api.goals.list, { space })),
			// The same Ahorro as getBalances (cycle.envelopes), already cached by Inicio and Registrar.
			queryOptions(convexQuery(api.balances.getHome, { space, today })),
		],
	});
	return { fund, goals, home };
}
