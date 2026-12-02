import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { WelcomeModal } from "@/features/onboarding/welcome-modal";
import { PlusSheet } from "@/features/plus/plus-sheet";

/** The welcome notice of the first visit and the Plus sheet its button opens. */
export function HomeWelcome({ name, welcomeSeen }: { name: string; welcomeSeen: boolean }) {
	const markWelcomeSeen = useMutation({
		mutationFn: useConvexMutation(api.profiles.markWelcomeSeen),
	});
	const [plansOpen, setPlansOpen] = useState(false);
	const closeWelcome = () => markWelcomeSeen.mutate({});

	return (
		<>
			<WelcomeModal
				visible={!welcomeSeen}
				name={name}
				onClose={closeWelcome}
				onSeePlus={() => {
					closeWelcome();
					setPlansOpen(true);
				}}
			/>
			<PlusSheet isPresented={plansOpen} onDismiss={() => setPlansOpen(false)} />
		</>
	);
}
