import { router } from "expo-router";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { Space } from "@/features/household/space";
import { useSpace } from "@/features/household/space-context";
import type { CommitmentItem, CommitmentSheetTarget } from "./commitments";
import { CommitmentsEmpty } from "./commitments-empty";
import { CommitmentsList } from "./commitments-list";
import { PaidSheet } from "./paid-sheet";
import { PaySheet } from "./pay-sheet";
import { useCommitmentsData } from "./use-commitments-data";

export function CommitmentsBody({ space, today }: { space: Space; today: string }) {
	const [sheet, setSheet] = useState<CommitmentSheetTarget | null>(null);
	// Without Plus, Nuestro espacio is read-only: every write opens the offer instead, like the web.
	const { readOnly } = useSpace();
	const list = useCommitmentsData(space, today);
	// The sheet looks its commitment up in the live list: gone (deleted elsewhere), it has nothing to show.
	const target = sheet ? list.items.find((item) => item.id === sheet.id) : null;
	const close = () => setSheet(null);

	function openSheet(next: CommitmentSheetTarget) {
		if (readOnly) router.push("/plus?feature=space");
		else setSheet(next);
	}

	function openForm(id?: CommitmentItem["id"]) {
		if (readOnly) router.push("/plus?feature=space");
		else router.push({ pathname: "/commitment", params: id ? { space, edit: id } : { space } });
	}

	return (
		<>
			{list.items.length === 0 && list.payments.length === 0 ? (
				<CommitmentsEmpty onAdd={() => openForm()} />
			) : (
				<CommitmentsList
					space={space}
					today={today}
					list={list}
					onOpenSheet={openSheet}
					onOpenForm={openForm}
				/>
			)}
			<BottomSheet isPresented={Boolean(target)} onDismiss={close}>
				{target && sheet?.kind === "pay" ? (
					<PaySheet space={space} item={target} today={today} onDone={close} />
				) : target?.status === "paid" ? (
					<PaidSheet space={space} item={target} today={today} onDone={close} />
				) : null}
			</BottomSheet>
		</>
	);
}
