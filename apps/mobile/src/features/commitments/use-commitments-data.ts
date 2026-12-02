import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import type { Space } from "@/features/household/space";

export type CommitmentsData = FunctionReturnType<typeof api.commitments.list>;

/** Opens today's cycle (suspends until it is open), then reads the commitments of the space. */
export function useCommitmentsData(space: Space, today: string) {
	useEnsureOpen(space, today);
	return useSuspenseQuery(convexQuery(api.commitments.list, { space, today })).data;
}
