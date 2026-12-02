import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field";
import { PlusSheet } from "@/features/plus/plus-sheet";
import { JoinButton } from "./join-button";
import { useShareInvite } from "./use-share-invite";

/** J1: Nuestro espacio before it exists. Inviting creates it; without Plus, the offer comes first. */
export function EmptyHousehold() {
	const { data: profile } = useQuery(convexQuery(api.profiles.myProfile, {}));
	const [offer, setOffer] = useState(false);
	const createHousehold = useConvexMutation(api.household.createHousehold);
	const {
		share: create,
		pending,
		error,
	} = useShareInvite(profile?.name ?? "", () => createHousehold({}));

	function invite() {
		if (profile?.hasPlus) create();
		else setOffer(true);
	}

	// The sheet closes by itself once Convex confirms Plus; closed before that, nothing is created.
	function closeOffer() {
		setOffer(false);
		if (profile?.hasPlus) create();
	}

	return (
		<>
			<EmptyState
				title="Aún no hay un espacio."
				line="Invita a tu pareja. Entran 2."
				action={{
					label: "Invitar a tu pareja",
					loading: pending,
					onPress: invite,
					testID: "household-invite",
				}}
			>
				<View className="mt-2 self-start">
					<JoinButton />
				</View>
				<FieldError>{error}</FieldError>
			</EmptyState>
			<PlusSheet isPresented={offer} feature="space" onDismiss={closeOffer} />
		</>
	);
}
