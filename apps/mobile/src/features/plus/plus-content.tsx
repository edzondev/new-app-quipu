import { useState } from "react";
import { OfferView } from "./offer-view";
import { PlansView } from "./plans-view";
import type { PlusFeature } from "./plus";

// The sheet unmounts its content when it closes, so each opening starts from the first view.
// Another sheet can show it in place of its own content (the goal form), so two sheets never stack.
export function PlusContent({
	feature,
	onClose,
}: {
	feature: PlusFeature | null;
	onClose: () => void;
}) {
	const [plans, setPlans] = useState(feature === null);

	if (plans || feature === null) {
		return <PlansView highlight={feature ?? undefined} onClose={onClose} />;
	}
	return <OfferView feature={feature} onPlans={() => setPlans(true)} onClose={onClose} />;
}
