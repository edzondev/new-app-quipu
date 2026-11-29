import type { api } from "@quipu/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

/** What Ajustes shows until it reads billing.status. */
export const SAMPLE_STATUS: NonNullable<FunctionReturnType<typeof api.billing.status>> = {
	kind: "free",
};
