import { SkeletonGroup } from "@/components/ui/skeleton";

export function RowsSkeleton() {
	return <SkeletonGroup className="gap-3 pt-6" blocks={["h-11", "h-11", "h-11"]} />;
}
