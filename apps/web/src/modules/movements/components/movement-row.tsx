import { formatCents } from "@quipu/backend/shared/format";
import { ENVELOPE_LABELS } from "#/lib/budget";
import { formatDay, monthName } from "#/lib/dates";

import { cn } from "cn";
import { ENVELOPE_DOT } from "#/lib/envelope-dot";
import { editDraft, type Movement } from "#/modules/register/movement-draft";

import { useRegister } from "#/modules/register/register-dialog";

const KIND = {
	expense: { name: "Gasto", adds: false },
	income: { name: "Ingreso", adds: true },
} satisfies Record<"expense" | "income", { name: string; adds: boolean }>;

function incomeLabel(row: Movement, when?: string) {
	if (row.extra) return "Ingreso · Extra";
	if (row.startsOn) return `Ingreso · Para ${monthName(row.startsOn)} · ${formatDay(row.date)}`;
	return when ? "Ingreso" : "Ingreso · Para este ciclo";
}

function rowText(row: Movement, when?: string) {
	const label = (envelope: Movement["envelope"]) => (envelope ? ENVELOPE_LABELS[envelope] : "");
	if (row.kind === "saving")
		return { name: "Ahorro", envelope: "Ahorro · no es gasto", sign: null };
	const { name, adds } = KIND[row.kind];
	const envelope = row.envelope ? label(row.envelope) : incomeLabel(row, when);
	return { name, envelope, sign: adds ? "+" : "−" };
}

export function MovementRow({ row, when }: { row: Movement; when?: string }) {
	const openRegister = useRegister();
	const { name, envelope, sign } = rowText(row, when);
	const adds = sign === "+";
	const detail = [envelope, when].filter(Boolean).join(" · ");
	const amount = formatCents(row.amountCents);
	const signedAmount = sign ? `${sign} S/ ${amount}` : `S/ ${amount}`;
	const text = (
		<>
			<span className="flex min-w-0 items-center gap-3.5">
				<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
					<span
						aria-hidden
						className={cn(
							"size-2 rounded-full",
							row.envelope ? ENVELOPE_DOT[row.envelope] : "bg-success",
						)}
					/>
				</span>
				<span className="min-w-0">
					<span className="block truncate text-[15px] leading-[1.3] font-semibold">
						{row.note || name}
					</span>
					<span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
						{detail}
					</span>
				</span>
			</span>
			<span className={cn("shrink-0 font-mono text-[15px]", adds && "text-success")}>
				{signedAmount}
			</span>
		</>
	);

	return (
		<li className="border-b border-border/60">
			<button
				type="button"
				onClick={() => openRegister(editDraft(row))}

				className="flex min-h-[60px] w-full items-center justify-between gap-4 py-2.5 text-left"
			>
				{text}
			</button>
		</li>
	);
}
