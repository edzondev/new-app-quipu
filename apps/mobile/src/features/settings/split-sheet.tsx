import { useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { Home } from "@/features/home/today-spend";
import type { Space } from "@/features/household/space";
import { readError } from "@/lib/read-error";
import { SplitForm } from "./split-form";

/** Editar reparto (C5): opened from Inicio («Ver ›») and from Ajustes. It closes once the split is saved. */
export function SplitSheet({
	home,
	space,
	isPresented,
	onDismiss,
}: {
	home: Home;
	space: Space;
	isPresented: boolean;
	onDismiss: () => void;
}) {
	const save = useMutation({ mutationFn: useConvexMutation(api.settings.updateSplit) });
	// Every way out clears the error, so the next opening does not start with the last one.
	const dismiss = () => {
		save.reset();
		onDismiss();
	};

	return (
		<BottomSheet isPresented={isPresented} onDismiss={dismiss}>
			<SplitForm
				home={home}
				space={space}
				saving={save.isPending}
				error={save.error ? readError(save.error) : null}
				onSave={(split) => save.mutate({ space, split }, { onSuccess: dismiss })}
				onClose={dismiss}
			/>
		</BottomSheet>
	);
}
