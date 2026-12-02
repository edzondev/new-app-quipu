import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { JoinForm } from "./join-form";

/**
 * «Tengo un código» and its sheet. From J1 it joins; from J3, with an empty household of one's own,
 * it deletes that one first (`replaceEmpty`).
 */
export function JoinButton({ replaceEmpty = false }: { replaceEmpty?: boolean }) {
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);

	return (
		<>
			<Button
				label="Tengo un código"
				variant="secondary"
				onPress={() => setOpen(true)}
				testID="household-join-open"
			/>
			<BottomSheet isPresented={open} onDismiss={close}>
				<JoinForm replaceEmpty={replaceEmpty} onClose={close} />
			</BottomSheet>
		</>
	);
}
