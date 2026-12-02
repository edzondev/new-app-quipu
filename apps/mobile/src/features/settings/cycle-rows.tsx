import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { splitLabel } from "@quipu/backend/shared/activity";
import { addDays, formatDay } from "@quipu/backend/shared/dates";
import type { Plan } from "@quipu/backend/shared/plan";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { FieldError } from "@/components/ui/field";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ListRow } from "@/components/ui/list-row";
import { type Cycle, cycleRowValue } from "@/features/cycle/cycle-days";
import { useEnsureOpen } from "@/features/cycle/use-ensure-open";
import { useLimaDate } from "@/features/cycle/use-lima-date";
import type { Space } from "@/features/household/space";
import { readError } from "@/lib/read-error";
import { CycleForm } from "./cycle-form";
import { SplitForm } from "./split-form";

type CycleSheetKind = "cycle" | "split";

/** Ciclo and Reparto read the open cycle of the space, so they wait for it; the rest of the group does not. */
export function CycleRows({
	space,
	cycle,
	nextCycle,
	locked,
}: {
	space: Space;
	/** The cycle that applies now: the personal plan, or the household cycle. */
	cycle: Plan;
	/** Personal only: the change saved for the next cycle. */
	nextCycle: Plan | null;
	/** Nuestro espacio without Plus is read-only: the rows open the paywall. */
	locked: boolean;
}) {
	const today = useLimaDate();
	useEnsureOpen(space, today);
	const { data: home } = useSuspenseQuery(convexQuery(api.balances.getHome, { space, today }));
	const [sheet, setSheet] = useState<CycleSheetKind | null>(null);
	const updatePlan = useConvexMutation(api.settings.updatePlan);
	const updateCycle = useConvexMutation(api.household.updateCycle);
	const saveCycle = useMutation({
		mutationFn: (next: Cycle) =>
			space === "household"
				? updateCycle(next)
				: // The pay amount is edited apart (Sueldo): a cycle change keeps it.
					updatePlan({ ...next, incomeCents: (nextCycle ?? cycle).incomeCents }),
	});
	const saveSplit = useMutation({ mutationFn: useConvexMutation(api.settings.updateSplit) });
	const error = saveCycle.error ?? saveSplit.error;
	const personal = space === "personal";
	const edit = (kind: CycleSheetKind) =>
		locked ? router.push("/plus?feature=space") : setSheet(kind);
	const close = () => setSheet(null);

	return (
		<>
			<ListRow
				label="Ciclo"
				value={cycleRowValue(cycle)}
				sub={
					nextCycle
						? `Desde el ${formatDay(addDays(home.endDate, 1))}: ${cycleRowValue(nextCycle)}.`
						: undefined
				}
				onPress={() => edit("cycle")}
				testID={personal ? "settings-cycle" : undefined}
			/>
			<ListRow
				label="Reparto"
				value={splitLabel(home.split)}
				onPress={() => edit("split")}
				testID={personal ? "settings-split" : undefined}
			/>
			<FieldError>{error ? readError(error) : null}</FieldError>
			<BottomSheet isPresented={sheet === "cycle"} onDismiss={close}>
				<CycleForm
					cycle={cycle}
					nextCycle={nextCycle}
					currentEndDate={home.endDate}
					onSave={(next) => saveCycle.mutate(next)}
					onClose={close}
				/>
			</BottomSheet>
			<BottomSheet isPresented={sheet === "split"} onDismiss={close}>
				<SplitForm
					home={home}
					space={space}
					onSave={(split) => saveSplit.mutate({ space, split })}
					onClose={close}
				/>
			</BottomSheet>
		</>
	);
}
