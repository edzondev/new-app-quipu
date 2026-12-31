import assert from "node:assert/strict";
import { defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
	assert(mode === "develop" || mode === "prod", "Usa --mode develop o --mode prod.");

	return {
		worker: {
			name: mode === "prod" ? "quipu-web-production" : "quipu-web-develop",
			entrypoint: "./src/server.ts",
			compatibilityDate: "2026-12-22",
			compatibilityFlags: ["nodejs_compat"],
			workersDev: mode === "develop",
			previewUrls: false,
			domains: mode === "prod" ? ["quipu-finance.app"] : [],
			// No cachear respuestas SSR autenticadas.
			cache: { enabled: false },
			assets: {
				// /terminos.html is served at /terminos, without a trailing-slash redirect.
				htmlHandling: "drop-trailing-slash",
				runWorkerFirst: false,
			},
			observability: {
				enabled: true,
				headSamplingRate: 0.1,
				traces: { enabled: true, headSamplingRate: 0.05 },
			},
		},
	};
});
