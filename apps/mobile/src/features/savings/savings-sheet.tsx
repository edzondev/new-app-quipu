import type { Space } from "@/features/household/space";
import { PlusContent } from "@/features/plus/plus-content";
import { ContributeSheet } from "./contribute-sheet";
import { FundGoalSheet } from "./fund-goal-sheet";
import type { Fund, Goal } from "./savings";
import { WithdrawSheet } from "./withdraw-sheet";

/** What the one sheet of Ahorros shows. `goalId: null` is the fund. */
export type SavingsPanel =
	| { kind: "contribute"; goalId: Goal["id"] | null }
	| { kind: "withdraw" | "fundGoal" | "plus" };

/** The content of the sheet for `panel`. `goal` is the one the panel points to, read from the live list. */
export function SavingsSheet({
	space,
	panel,
	goal,
	fund,
	savingsCents,
	onDone,
}: {
	space: Space;
	panel: SavingsPanel;
	goal: Goal | null;
	fund: Fund;
	savingsCents: number;
	onDone: () => void;
}) {
	switch (panel.kind) {
		case "contribute":
			return (
				<ContributeSheet
					space={space}
					savingsCents={savingsCents}
					fund={fund}
					goal={goal}
					editing={null}
					onDone={onDone}
				/>
			);
		case "withdraw":
			return (
				<WithdrawSheet space={space} fundCents={fund.fundCents} editing={null} onDone={onDone} />
			);
		case "fundGoal":
			return (
				<FundGoalSheet
					space={space}
					fundGoalCents={fund.fundGoalCents}
					suggestedCents={fund.suggestedFundGoalCents}
					onDone={onDone}
				/>
			);
		case "plus":
			return <PlusContent feature="goals" onClose={onDone} />;
	}
}
