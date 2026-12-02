import type { PlusHistory, PlusStatus } from "@quipu/backend/shared/billing";
import { runsAtFor } from "@quipu/backend/shared/deletion";
import { limaDay } from "@/features/household/invite";

/** Plus the store still charges for: deleting the account does not cancel it. «ending» is cancelled already. */
export function isStillCharged(status: PlusStatus) {
	return status.kind === "paid" || status.kind === "pastDue";
}

type DeletionSpace = { partnerName: string | null; plus: { payerIsMe: boolean; active: boolean } };

/** What the warning before deleting the account lists, and whether a Plus is still being charged. */
export function deletionLines({
	space,
	plusHistory,
	status,
	today,
}: {
	space: DeletionSpace | null;
	plusHistory: PlusHistory;
	status: PlusStatus;
	today: string;
}) {
	const partner = space?.partnerName ?? null;
	const lines = [
		space ? "Saldrás de Nuestro espacio." : null,
		space && partner ? `Lo que anotaste ahí se queda para ${partner}.` : null,
		space && partner && space.plus.payerIsMe && space.plus.active
			? `${partner} perderá Plus el ${limaDay(runsAtFor(today))}.`
			: null,
		plusHistory === "paid"
			? "El registro de tus pagos queda en la plataforma donde pagaste."
			: null,
	].filter((line): line is string => line !== null);

	return { lines, stillPaying: isStillCharged(status) };
}
