import type { ConvexQueryClient } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import type { QueryClient } from "@tanstack/react-query";

export function ensureOpenQueryKey(today: string) {
	return ["ensureOpen", today] as const;
}

export async function runEnsureOpen(convexQueryClient: ConvexQueryClient) {
	if (import.meta.env.SSR) {
		const http = convexQueryClient.serverHttpClient;
		if (!http) throw new Error("Convex HTTP client missing during SSR");
		return http.mutation(api.cycles.ensureOpen, {});
	}
	return convexQueryClient.convexClient.mutation(api.cycles.ensureOpen, {});
}

/** Ensures today's cycle is open; caches the promise so navigations do not re-mutate. */
export function ensureOpenCycle(
	queryClient: QueryClient,
	convexQueryClient: ConvexQueryClient,
	today: string,
) {
	return queryClient.query({
		queryKey: ensureOpenQueryKey(today),
		staleTime: Number.POSITIVE_INFINITY,
		queryFn: () => runEnsureOpen(convexQueryClient),
	});
}
