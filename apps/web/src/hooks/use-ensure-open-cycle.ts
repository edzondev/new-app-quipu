import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { ensureOpenQueryKey, runEnsureOpen } from "#/lib/ensure-open-cycle";

/**
 * Subscribes to the ensureOpen cache populated by `_app` beforeLoad.
 * Depends on today so a Lima day flip re-runs ensureOpen without a navigation.
 */
export function useEnsureOpenCycle(today: string) {
	const { convexQueryClient } = useRouteContext({ from: "__root__" });

	const ensureOpen = useQuery({
		queryKey: ensureOpenQueryKey(today),
		staleTime: Number.POSITIVE_INFINITY,
		queryFn: () => runEnsureOpen(convexQueryClient),
	});

	return { cycle: ensureOpen.data, isSuccess: ensureOpen.isSuccess, isError: ensureOpen.isError };
}
