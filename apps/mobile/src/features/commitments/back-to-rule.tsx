import { router } from "expo-router";
import { Text } from "react-native";
import { RowLink } from "@/components/ui/row-link";
import type { Space } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";
import type { CommitmentItem } from "./commitments";
import { useCommitmentActions } from "./use-commitment-actions";

/** "Volver al 28": takes this month's change back. Its own actions, so its error stays under its row. */
export function BackToRule({
	space,
	item,
	label,
}: {
	space: Space;
	item: CommitmentItem;
	label: string;
}) {
	// Without Plus, Nuestro espacio is read-only: every write opens the offer instead, like the web.
	const { readOnly } = useSpace();
	const actions = useCommitmentActions(space);
	return (
		<>
			<RowLink
				label={label}
				disabled={actions.pending}
				onPress={() => {
					if (readOnly) router.push("/plus?feature=space");
					else void actions.run({ kind: "clearDue", id: item.id });
				}}
			/>
			{actions.error ? (
				<Text accessibilityRole="alert" className="text-[13px] text-warning-foreground">
					{actions.error}
				</Text>
			) : null}
		</>
	);
}
