import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { applySecurityHeaders } from "./lib/security-headers";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
if (!convexUrl) throw new Error("Falta VITE_CONVEX_URL");

const securityHeaders = createMiddleware().server(async ({ next }) => {
	const result = await next();
	const response = new Response(result.response.body, result.response);
	applySecurityHeaders(response.headers, convexUrl);
	return response;
});

const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
	requestMiddleware: [securityHeaders, csrfMiddleware],
}));
