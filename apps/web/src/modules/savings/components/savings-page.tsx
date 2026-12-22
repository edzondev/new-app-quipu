import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { formatCents } from "@quipu/backend/shared/format";
import { useLimaDate } from "#/hooks/use-lima-date";
import { useEnsureOpenCycle } from "#/hooks/use-ensure-open-cycle";
import { GoalsSection } from "./goals-section";
import { GoalFormDialog } from "./goal-form-dialog";
import type { Goal } from "./goal-card";
import { ContributeForm } from "./contribute-dialog";
import { FormSheet } from "#/components/form-sheet";
import { ReloadError } from "#/components/reload-error";
export function SavingsPage() {
	const today = useLimaDate();
	const open = useEnsureOpenCycle(today);

	const list = useQuery(convexQuery(api.goals.list, {}));
	const home = useQuery(convexQuery(api.balances.getHome, open.isSuccess ? { today } : "skip"));
	const [editing, edit] = useState<Goal["id"] | "new">();
	const [selected, select] = useState<Goal["id"]>();
	if (open.isError || list.isError || home.isError)
		return <ReloadError message="No pudimos cargar tus ahorros." />;
	if (!list.data || !home.data) return null;
	const { goals, freeCents } = list.data;
	const goal = goals.find((g) => g.id === selected);
	// What is set aside this cycle and what was saved before without a goal: all of it can go to a goal.
	const generalCents = home.data.savingsCents + freeCents;
	return (
		<section>
			<h1 className="font-heading text-3xl">Ahorros</h1>
			<p>Ahorro general · S/ {formatCents(generalCents)}</p>
			<GoalsSection goals={goals} onNew={() => edit("new")} onEdit={edit} onContribute={select} />
			<GoalFormDialog
				open={Boolean(editing)}
				goal={goals.find((g) => g.id === editing)}
				onClose={() => edit(undefined)}
			/>
			<FormSheet
				open={Boolean(goal)}
				onOpenChange={(next) => {
					if (!next) select(undefined);
				}}
			>
				{goal && <ContributeForm goal={goal} onDone={() => select(undefined)} />}
			</FormSheet>
		</section>
	);
}
