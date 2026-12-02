import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SkeletonGroup } from "@/components/ui/skeleton";
import { ActivityList } from "./activity-list";

function ActivityPages({ today }: { today: string }) {
	const [{ data: first }] = useSuspenseQueries({
		queries: [queryOptions(convexQuery(api.activity.list, {}))],
	});
	// A new change moves the newest page, and the older pages, read from fixed cursors, would hide
	// the event between them: the list starts again from the newest page.
	return <ActivityList key={first.next ?? "last"} first={first} today={today} />;
}

/** J15: the household's activity, loading and failing on its own. */
export function ActivityView({ today }: { today: string }) {
	return (
		<LoadBoundary
			message="No pudimos cargar la actividad."
			fallback={
				<SkeletonGroup className="gap-3.5 pt-8" blocks={["h-4 w-40", "h-14", "h-14", "h-14"]} />
			}
		>
			<ActivityPages today={today} />
		</LoadBoundary>
	);
}
