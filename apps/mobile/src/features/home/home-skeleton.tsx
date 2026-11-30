import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadError, LoadTimeout } from "@/components/ui/load-boundary";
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

/** Full screen while the profile is unknown, so the tabs do not show empty; O3 if it takes over 8 s. */
export function HomeLoading() {
	const insets = useSafeAreaInsets();
	const queryClient = useQueryClient();
	const [timedOut, setTimedOut] = useState(false);

	return (
		<View className="flex-1 bg-background px-6" style={{ paddingTop: insets.top + 12 }}>
			{timedOut ? (
				<LoadError
					message="No pudimos cargar tu inicio."
					onRetry={() => {
						setTimedOut(false);
						void queryClient.refetchQueries({
							queryKey: convexQuery(api.profiles.myProfile, {}).queryKey,
						});
					}}
				/>
			) : (
				<LoadTimeout onTimeout={() => setTimedOut(true)}>
					<HomeSkeleton />
				</LoadTimeout>
			)}
		</View>
	);
}
