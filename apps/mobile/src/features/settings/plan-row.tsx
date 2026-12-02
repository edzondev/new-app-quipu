import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { planRowLine } from "@quipu/backend/shared/billing";
import { useSuspenseQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ListRow } from "@/components/ui/list-row";

export function PlanRow({ today }: { today: string }) {
	const { data: status } = useSuspenseQuery(convexQuery(api.billing.status, {}));

	return (
		<ListRow
			label="Tu plan"
			value={status ? planRowLine(status, today) : undefined}
			onPress={() => router.push("/plan")}
		/>
	);
}
