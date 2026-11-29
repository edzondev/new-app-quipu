import type { api } from "@quipu/backend/convex/_generated/api";
import { formatDay, getLimaDate } from "@quipu/backend/shared/dates";
import { firstName } from "@quipu/backend/shared/household";
import type { FunctionReturnType } from "convex/server";

type JoinReason = Extract<
	FunctionReturnType<typeof api.household.joinHousehold>,
	{ ok: false }
>["reason"];

/** What the space is called until someone renames it. */
export const DEFAULT_SPACE_NAME = "Nuestro espacio";

/** The web page that shows the invite; the code also goes as text, in case the link does not open. */
export function inviteUrl(code: string) {
	return `https://quipu-finance.app/unirme/${code}`;
}

/** J2: what the phone's share menu sends. */
export function inviteMessage(name: string, code: string) {
	return `${firstName(name)} te invitó a llevar juntos los gastos de la casa en Quipu\n${inviteUrl(code)}\nCódigo: ${code}`;
}

/** A query does not run again when time passes, so the screen compares with its own clock. */
export function isInviteExpired(expiresAt: number, now: number) {
	return expiresAt <= now;
}

/** «5 nov»: the Lima day of a moment the server stored (an invite's end, the day the partner joined). */
export function limaDay(ms: number) {
	return formatDay(getLimaDate(new Date(ms)));
}

/** Why joinHousehold did not join, with the web's texts (join-page.tsx). */
export function joinReasonText(reason: JoinReason, inviter: string) {
	switch (reason) {
		case "rate_limited":
			return "Muchos intentos. Prueba de nuevo en unos minutos.";
		case "invalid":
			return "Ese código no existe. Revísalo o pide uno nuevo.";
		case "expired":
		case "full":
			return `Esta invitación ya no sirve. Pídele a ${inviter} que te envíe otra.`;
	}
}
