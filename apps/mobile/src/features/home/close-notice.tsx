import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { closeNoticeText, householdCloseNoticeText } from "@quipu/backend/shared/close-notice";
import { useMutation } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { router } from "expo-router";
import { View } from "react-native";
import { Notice } from "@/components/ui/notice";

type Closed = NonNullable<FunctionReturnType<typeof api.cycles.getUnseenClosed>>;

/**
 * The cycle that closed since the last visit (J16a/b in Nuestro espacio). «X» marks it seen; «Ver en
 * Progreso» leaves it for later.
 */
export function CloseNotice({ closed, together = false }: { closed: Closed; together?: boolean }) {
	const markSeen = useMutation({
		mutationFn: useConvexMutation(api.cycles.markClosedSeen),
	});
	const short = together ? closed.shortfallCents > 0 : closed.carriedCents < 0;

	return (
		<View testID={together ? "household-close-notice" : undefined} className="mt-4">
			<Notice
				tone={short ? "warning" : "primary"}
				onDismiss={() => markSeen.mutate({ cycleId: closed.cycleId })}
				action={{
					label: "Ver en Progreso",
					onPress: () => router.navigate("/progress"),
				}}
			>
				{together ? householdCloseNoticeText(closed) : closeNoticeText(closed)}
			</Notice>
		</View>
	);
}
