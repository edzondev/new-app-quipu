import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";

/** Who has Plus, from Convex and pushed by its websocket. Undefined while it loads. */
export function usePlus() {
	const profile = useQuery(convexQuery(api.profiles.myProfile, {}));
	const status = useQuery(convexQuery(api.billing.status, {}));
	return {
		hasPlus: profile.data?.hasPlus,
		userId: profile.data?.userId,
		status: status.data ?? undefined,
	};
}
