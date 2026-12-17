import { type ReactNode, useState } from "react";
import { FormSheet, FormSheetPopup } from "#/components/form-sheet";
import { ACTION } from "#/lib/typography";

export function ActionDialog({
	label,
	defaultOpen = false,
	className = ACTION,
	children,
}: {
	label: string;
	defaultOpen?: boolean;
	className?: string;
	children: (close: () => void) => ReactNode;
}) {
	const [open, setOpen] = useState(defaultOpen);

	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				className={className}
				onClick={() => setOpen(true)}
			>
				{label}
			</button>
			<FormSheet open={open} onOpenChange={setOpen}>
				<FormSheetPopup>{children(() => setOpen(false))}</FormSheetPopup>
			</FormSheet>
		</>
	);
}
