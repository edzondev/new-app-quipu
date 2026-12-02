import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadError } from "@/components/ui/load-error";
import { LoadTimeout } from "@/components/ui/load-timeout";
import { HomeSkeleton } from "./home-skeleton";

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
