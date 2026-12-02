import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { View } from "react-native";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import type { Space } from "@/features/household/space";
import { CyclesPage } from "./cycles-page";
import { Streak } from "./streak";

/** Progreso's data. Today's cycle is opened first, so a cycle that just ended is already in the list. */
export function ProgressBody({ space, today }: { space: Space; today: string }) {
	useEnsureOpen(space, today);
	const [{ data: streak }, { data: page }] = useSuspenseQueries({
		queries: [
			queryOptions(convexQuery(api.progress.streak, { space })),
			queryOptions(convexQuery(api.progress.list, { space })),
		],
	});

	return (
		<>
			{streak.hasActive ? (
				<View testID="progress-streak">
					<Streak streak={streak.streak} exact={streak.exact} />
				</View>
			) : null}
			<CyclesPage page={page} space={space} today={today} first skips={0} />
		</>
	);
}
