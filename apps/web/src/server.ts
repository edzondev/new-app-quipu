import handler from "@tanstack/react-start/server-entry";
import { applySecurityHeaders } from "./lib/security-headers";
import { shouldRunAppWorker } from "./lib/worker-paths";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
if (!convexUrl) throw new Error("Falta VITE_CONVEX_URL");

function notFound() {
	const headers = new Headers({ "Content-Type": "text/plain; charset=utf-8" });
	applySecurityHeaders(headers, convexUrl);
	return new Response("Not Found", { status: 404, headers });
}

export default {
	fetch(request: Request) {
		const { pathname } = new URL(request.url);
		if (!shouldRunAppWorker(pathname)) return notFound();
		return handler.fetch(request);
	},
};
