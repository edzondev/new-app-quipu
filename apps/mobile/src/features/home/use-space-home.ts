import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import type { Space } from "@/features/household/space";

/**
 * What both Inicio read of a space, as options: each one adds its own to the same `useSuspenseQueries`,
 * so they all load at once.
 */
export function spaceHomeQueries(space: Space, today: string) {
	return [
		queryOptions(convexQuery(api.balances.getHome, { space, today })),
		queryOptions(convexQuery(api.commitments.list, { space, today })),
	] as const;
}

/** Opens today's cycle (suspends until it is open) and returns the close notice nobody has seen yet. */
export function useOpenSpace(space: Space, today: string) {
	useEnsureOpen(space, today);
	// Not suspended: if it fails there is just no notice, and Inicio loads as usual.
	const { data: closed } = useQuery(convexQuery(api.cycles.getUnseenClosed, { space }));
	return closed;
}
