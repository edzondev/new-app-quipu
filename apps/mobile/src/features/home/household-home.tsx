import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/budget";
import { queryOptions, useSuspenseQueries } from "@tanstack/react-query";
import { Text } from "react-native";
import Animated from "react-native-reanimated";
import { enterAt } from "@/lib/motion";
import { CloseNotice } from "./close-notice";
import { SpaceHome } from "./space-home";
import { spaceHomeQueries, useOpenSpace } from "./use-space-home";

/** Inicio of Nuestro espacio once both are in (C4). Its data lives here, so a failure remounts only this part. */
export function HouseholdHome({ today, partnerName }: { today: string; partnerName: string }) {
	const closed = useOpenSpace("household", today);
	const [{ data: home }, { data: commitments }, { data: contributions }] = useSuspenseQueries({
		queries: [
			...spaceHomeQueries("household", today),
			queryOptions(convexQuery(api.household.contributions, { today })),
		],
	});

	return (
		<>
			{closed ? (
				<Animated.View entering={enterAt(0)}>
					<CloseNotice closed={closed} together />
				</Animated.View>
			) : null}
			<SpaceHome home={home} items={commitments.items} today={today} together>
				<Text testID="household-contributions" className="mt-2.5 text-[13px] text-muted-foreground">
					{`Aportes del ciclo · Tú S/ ${formatCents(contributions.mineCents)} · ${partnerName} S/ ${formatCents(contributions.partnerCents)}`}
				</Text>
			</SpaceHome>
		</>
	);
}
