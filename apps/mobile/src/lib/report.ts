// Errors nobody sees on the phone, sent to the Convex logs (`App · …`). Never what the person wrote.
import { api } from "@quipu/backend/convex/_generated/api";
import { ConvexHttpClient } from "convex/browser";
import Constants from "expo-constants";
import * as Updates from "expo-updates";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) throw new Error("Falta EXPO_PUBLIC_CONVEX_URL");

// Over HTTP and with no session: the error to tell may be that the session does not open.
const client = new ConvexHttpClient(convexUrl);

// The build, and the OTA update it runs.
const app = `${Constants.expoConfig?.version ?? "?"} ${Updates.updateId ?? "build"}`;

/** Better Auth and the stores answer with plain objects: `{ status, code, message }`. */
function read(error: unknown): string {
	if (typeof error === "string") return error;
	if (error instanceof Error) return `${error.name}: ${error.message}`;
	if (typeof error !== "object" || !error) return String(error);
	const parts = [
		"status" in error ? error.status : "",
		"code" in error ? error.code : "",
		"message" in error ? error.message : "",
	];
	return parts.filter(Boolean).join(" ") || "sin detalle";
}

/** Only the first line and nothing from a `{` on: there Convex quotes the values of the call. */
export function describe(error: unknown): string {
	return read(error)
		.split(/[\n{]/)[0]
		.replace(/\S+@\S+/g, "[correo]")
		.trim()
		.slice(0, 300);
}

/** `place`: where it happened. It never fails nor makes anyone wait. */
export function report(place: string, error: unknown) {
	if (__DEV__) return;
	client.mutation(api.clientErrors.report, { place, message: describe(error), app }).catch(() => {
		// Without a connection the report is lost: there is no one else to tell.
	});
}

/** What no `catch` takes: a crash, and a rejected promise, which a release build drops in silence. */
export function reportUncaught() {
	if (__DEV__) return;
	const previous = ErrorUtils.getGlobalHandler();
	ErrorUtils.setGlobalHandler((error, isFatal) => {
		report(isFatal ? "cierre inesperado" : "sin capturar", error);
		previous(error, isFatal);
	});
	if (
		HermesInternal &&
		"enablePromiseRejectionTracker" in HermesInternal &&
		typeof HermesInternal.enablePromiseRejectionTracker === "function"
	) {
		HermesInternal.enablePromiseRejectionTracker({
			allRejections: true,
			onUnhandled: (_id: number, error: unknown) => report("promesa", error),
		});
	}
}
