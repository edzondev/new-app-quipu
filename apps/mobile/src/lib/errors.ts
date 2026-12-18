import { ConvexError } from "convex/values";

/** What went wrong, in the server's own words when it has them. */
export function errorText(caught: unknown): string {
	return caught instanceof ConvexError && typeof caught.data === "string"
		? caught.data
		: "Algo salió mal. Inténtalo otra vez.";
}
