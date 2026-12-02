import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { InviteBlock } from "@/features/household/invite-block";
import { HomeSkeleton } from "./home-skeleton";
import { HouseholdHome } from "./household-home";
import { HouseholdNotices } from "./household-notices";

/** Inicio's Nuestro espacio: its notices, then waiting for the partner (J3) or the space itself. */
export function HouseholdBody({ name, today }: { name: string; today: string }) {
	const { data: household } = useQuery(convexQuery(api.household.get, {}));

	// Null only for a moment after leaving: the space goes back to Personal.
	if (!household) return <HomeSkeleton />;

	return (
		<View>
			<HouseholdNotices household={household} />
			{household.partnerName === null ? (
				<View className="mt-6">
					<InviteBlock household={household} name={name} />
				</View>
			) : (
				<LoadBoundary message="No pudimos cargar tu inicio." fallback={<HomeSkeleton />}>
					<HouseholdHome today={today} partnerName={household.partnerName} />
				</LoadBoundary>
			)}
		</View>
	);
}
