import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { readError } from "#/lib/read-error";
import { useOpenPlus } from "../plus-provider";
import { WelcomeCard } from "./welcome-card";

/** What Inicio says about the plan, once: B1 after Primeros pasos, to whoever has no Plus. */
export function PlanNotice() {
	const profile = useQuery(convexQuery(api.profiles.myProfile, {}));
	const openPlus = useOpenPlus();
	const markWelcome = useMutation({ mutationFn: useConvexMutation(api.profiles.markWelcomeSeen) });
	// The closed notice stays for its exit animation, and it does not open again in the same visit to Inicio.
	const [closed, setClosed] = useState<{ toPlans: boolean } | null>(null);
	const picked =
		!!profile.data &&
		!profile.data.hasPlus &&
		profile.data.plan !== null &&
		!profile.data.welcomeSeen;

	const close = (toPlans: boolean) => {
		if (closed) return;
		setClosed({ toPlans });
		markWelcome.mutate({});
		if (toPlans) openPlus({});
	};
	// Off to PW1, focus stays with PW1.
	const finalFocus = () => !closed?.toPlans;
	// If saving "seen" fails, the notice stays closed for this visit (never a second modal) and
	// unseen on the server, so it comes back next time unless the retry works.

	return (
		<>
			{markWelcome.isError && closed ? (
				<div role="alert" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
					<p className="text-warning-foreground">{readError(markWelcome.error)}</p>
					<Button variant="outline" size="sm" onClick={() => markWelcome.mutate({})}>
						Reintentar
					</Button>
				</div>
			) : null}
			<Dialog
				open={picked && closed === null}
				// A click outside does not close it: only the buttons, the X or Escape.
				disablePointerDismissal
				onOpenChange={(open) => {
					if (!open) close(false);
				}}
			>
				{(picked || closed) && profile.data ? (
					<WelcomeCard name={profile.data.name} finalFocus={finalFocus} onClose={close} />
				) : null}
			</Dialog>
		</>
	);
}
