import { api } from "@quipu/backend/convex/_generated/api";
import { useConvexAuth, useQuery } from "convex/react";
import { Stack } from "expo-router";
import { createContext, useState } from "react";
import { Loading, Failure, paper } from "./ui";

export const ProfileName = createContext("");
export function SessionRoutes() {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const [retry, setRetry] = useState(false);
	const profile = useQuery(api.profiles.myProfile, isAuthenticated && !retry ? {} : "skip");
	if (isLoading || (isAuthenticated && profile === undefined)) return <Loading />;
	if (isAuthenticated && profile === null)
		return (
			<Failure
				retry={() => {
					setRetry(true);
					setTimeout(() => setRetry(false), 0);
				}}
			/>
		);
	return (
		<ProfileName.Provider value={profile?.name ?? ""}>
			<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper } }}>
				<Stack.Protected guard={!isAuthenticated}>
					<Stack.Screen name="registro" />
				</Stack.Protected>
				<Stack.Protected guard={isAuthenticated && !profile?.plan}>
					<Stack.Screen name="onboarding" />
				</Stack.Protected>
				<Stack.Protected guard={!!profile?.plan}>
					<Stack.Screen name="(tabs)" />
				</Stack.Protected>
			</Stack>
		</ProfileName.Provider>
	);
}
