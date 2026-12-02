import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { Share } from "react-native";
import { readError } from "@/lib/read-error";
import { useSingleFlight } from "@/lib/use-single-flight";
import { inviteMessage } from "./invite";

/**
 * Makes a code (creating the household or a new invite) and shares it at once with the phone's own
 * share menu (J2). Cancelling it leaves the invite as it is (J3).
 */
export function useShareInvite(name: string, create: () => Promise<{ code: string }>) {
	const mutation = useMutation({ mutationFn: create });
	const share = useSingleFlight(async () => {
		const { code } = await mutation.mutateAsync();
		await Share.share({ message: inviteMessage(name, code) });
	});

	return {
		share: () => void share(undefined),
		pending: mutation.isPending,
		error: mutation.error ? readError(mutation.error) : null,
	};
}

/** «Volver a enviar invitación»: a new code for the household. The old one stops working. */
export function useSendInvite(name: string) {
	const createInvite = useConvexMutation(api.household.createInvite);
	return useShareInvite(name, () => createInvite({}));
}
