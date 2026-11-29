import type { api } from "@quipu/backend/convex/_generated/api";
import { formatCents } from "@quipu/backend/shared/budget";
import type { FunctionReturnType } from "convex/server";

type TodaySpendInput = Pick<
	FunctionReturnType<typeof api.balances.getHome>,
	"overCents" | "spentTodayCents" | "leftCents" | "dailyCents"
>;

export function amountParts(cents: number) {
	const [whole, decimals] = formatCents(cents).split(".");
	return { whole, decimals: decimals ?? "00" };
}

/** The free money the day number divides: what «Cómo se calcula» shows. Same sum as the web. */
export function freeCents({
	needsCents,
	wantsCents,
	pendingCents,
	spentTodayCents,
}: Pick<
	FunctionReturnType<typeof api.balances.getHome>,
	"needsCents" | "wantsCents" | "pendingCents" | "spentTodayCents"
>) {
	return Math.max(0, needsCents + wantsCents - pendingCents + spentTodayCents);
}

const LABELS = {
	personal: { over: "Hoy te pasaste", spent: "Te queda hoy", daily: "Puedes gastar hoy" },
	// C4 says «juntos» for the daily number; the other two come from the web.
	together: { over: "Hoy se pasaron", spent: "Les queda hoy", daily: "Pueden gastar hoy juntos" },
} as const;

/** Same rule as the web home page: over → left today → daily. `together`: Nuestro espacio. */
export function todaySpendSummary(
	{ overCents, spentTodayCents, leftCents, dailyCents }: TodaySpendInput,
	together = false,
) {
	const over = overCents > 0;
	const spent = spentTodayCents > 0;
	const cents = over ? overCents : spent ? leftCents : dailyCents;
	const { whole, decimals } = amountParts(cents);
	const labels = LABELS[together ? "together" : "personal"];
	const label = over ? labels.over : spent ? labels.spent : labels.daily;
	return { whole, decimals, label, over, daily: !over && !spent };
}
