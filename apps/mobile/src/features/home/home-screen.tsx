import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import { SpaceGate } from "@/features/household/space-gate";
import { useSpace } from "@/features/household/space-context";
import { TAB_BAR_SPACE } from "@/features/navigation/tab-bar";
import { HomeHeader } from "./home-header";
import { HomeLoading } from "./home-loading";
import { HomeSkeleton } from "./home-skeleton";
import { HomeWelcome } from "./home-welcome";
import { HouseholdBody } from "./household-body";
import { PersonalHome } from "./personal-home";

function HomeContent({ name }: { name: string }) {
	const { space } = useSpace();
	const today = useLimaDate();

	if (space === "household") return <HouseholdBody name={name} today={today} />;
	return (
		<LoadBoundary message="No pudimos cargar tu inicio." fallback={<HomeSkeleton />}>
			<PersonalHome today={today} />
		</LoadBoundary>
	);
}

export function HomeScreen() {
	const insets = useSafeAreaInsets();
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));

	if (!profile) return <HomeLoading />;

	return (
		<View testID="home-screen" className="flex-1 bg-background">
			<ScrollView
				className="flex-1"
				contentContainerClassName="grow px-6"
				contentContainerStyle={{
					paddingTop: insets.top + 12,
					paddingBottom: insets.bottom + TAB_BAR_SPACE,
				}}
			>
				<HomeHeader name={profile.name} />
				<SpaceGate>
					<HomeContent name={profile.name} />
				</SpaceGate>
			</ScrollView>
			<HomeWelcome name={profile.name} welcomeSeen={profile.welcomeSeen} />
		</View>
	);
}
