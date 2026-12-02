import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PlusContent } from "./plus-content";
import type { PlusFeature } from "./plus";

export function PlusSheet({
	isPresented,
	onDismiss,
	feature = null,
}: {
	isPresented: boolean;
	onDismiss: () => void;
	feature?: PlusFeature | null;
}) {
	return (
		<BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
			<PlusContent feature={feature} onClose={onDismiss} />
		</BottomSheet>
	);
}
