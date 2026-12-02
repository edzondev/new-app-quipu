import type { api } from "@quipu/backend/convex/_generated/api";
import { wholeSoles } from "@quipu/backend/shared/budget";
import type { FunctionReturnType } from "convex/server";

export type ProgressPage = FunctionReturnType<typeof api.progress.list>;
export type ProgressCycle = ProgressPage["cycles"][number];

export const LOAD_ERROR = "No pudimos cargar tu progreso.";

export function marginText(marginCents: number) {
	if (marginCents > 0) {
		return { text: `Sobró S/ ${wholeSoles(marginCents)}`, className: "text-foreground" };
	}
	if (marginCents < 0) {
		return {
			text: `Te pasaste por S/ ${wholeSoles(-marginCents)}`,
			className: "text-warning-foreground",
		};
	}
	return { text: "Cerraste sin sobrante", className: "text-muted-foreground" };
}

export function leftText(cents: number) {
	return cents < 0
		? { text: `Exceso S/ ${wholeSoles(-cents)}`, over: true }
		: { text: `Sobró S/ ${wholeSoles(cents)}`, over: false };
}
