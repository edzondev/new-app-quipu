import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { acceptClientError } from "./rateLimits";

/** One line, so that a report cannot pass for another one. */
function clean(text: string, max: number) {
	return text.replace(/\s+/g, " ").slice(0, max);
}

/**
 * An error the phone did not show anyone, for the logs. It saves nothing. Public and with no session:
 * the error may be that the session does not open.
 */
// oxlint-disable-next-line @convex-dev/require-access-control -- it writes only to the logs, under a limit
export const report = mutation({
	args: { place: v.string(), message: v.string(), app: v.string() },
	returns: v.null(),
	handler: async (ctx, { place, message, app }) => {
		if (await acceptClientError(ctx)) {
			console.error(`App · ${clean(place, 40)} · ${clean(message, 300)} · ${clean(app, 60)}`);
		}
		return null;
	},
});
