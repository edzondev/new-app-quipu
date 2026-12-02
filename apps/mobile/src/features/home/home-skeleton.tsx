import { View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";

/** Inicio's shape while its data loads (O1): quiet blocks, no spinner. */
export function HomeSkeleton() {
	return (
		<View accessibilityLabel="Cargando" accessibilityState={{ busy: true }} className="gap-6 pt-6">
			<Skeleton className="h-3 w-28" />
			<Skeleton className="h-20 w-56" />
			<Skeleton className="h-3 w-64" />
			<View className="gap-3">
				<Skeleton className="h-14" />
				<Skeleton className="h-14" />
				<Skeleton className="h-14" />
			</View>
		</View>
	);
}
