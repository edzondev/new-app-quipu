import { ConvexError } from "convex/values";
import { report } from "./report";

/** What went wrong, in the server's own words when it has them. Without them, it goes to the logs. */
export function errorText(caught: unknown): string {
	if (caught instanceof ConvexError && typeof caught.data === "string") return caught.data;
	report("acción", caught);
	return "Algo salió mal. Inténtalo otra vez.";
}
