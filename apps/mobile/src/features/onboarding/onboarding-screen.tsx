import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingForm } from "./onboarding-form";

export function OnboardingScreen() {
	const insets = useSafeAreaInsets();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));

	// The form waits for the profile: with a plan, Primeros pasos is closed and the form must not flash.
	if (profile === undefined) {
		return (
			<View className="flex-1 gap-3 bg-background px-6" style={{ paddingTop: insets.top + 12 }}>
				<Skeleton className="h-10 w-56" />
				<Skeleton className="h-14" />
				<Skeleton className="h-14" />
			</View>
		);
	}
	// Primeros pasos can't be reopened once there is a personal plan.
	if (profile?.plan) return <Redirect href="/" />;

	// The form starts its name from the profile, so it mounts only once the profile is here.
	return <OnboardingForm profileName={profile?.name ?? ""} />;
}
