import { LoadBoundary } from "@/components/ui/load-boundary";
import { SkeletonGroup } from "@/components/ui/skeleton";
import type { Space } from "@/features/household/space";
import { MovementsList } from "./movements-list";

/** The rows of a space, loading and failing on their own. */
export function MovementsView({ space, today }: { space: Space; today: string }) {
	return (
		<LoadBoundary
			message="No pudimos cargar tus movimientos."
			fallback={
				<SkeletonGroup
					className="gap-3.5 pt-3.5"
					blocks={["h-4 w-40 self-center", "h-11 w-64", "h-14", "h-14", "h-14"]}
				/>
			}
		>
			{/* A new space or day remounts the list: an open sheet never writes to the wrong one. */}
			<MovementsList key={`${space}-${today}`} space={space} today={today} />
		</LoadBoundary>
	);
}
