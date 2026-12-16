import assert from "node:assert/strict";
import { defineConfig } from "cf/config";

export default defineConfig(({ mode }) => {
	assert(mode === "develop" || mode === "prod", "Usa --mode develop o --mode prod.");

	return {
		worker: {
			name: mode === "prod" ? "quipu-web-production" : "quipu-web-develop",
			entrypoint: "@tanstack/react-start/server-entry",
			compatibilityDate: "2025-09-02",
			compatibilityFlags: ["nodejs_compat"],
			workersDev: mode === "develop",
			previewUrls: false,
			domains: mode === "prod" ? ["beta.quipu-finance.app"] : [],
			// No cachear respuestas SSR autenticadas.
			cache: { enabled: false },
			observability: {
				enabled: true,
				headSamplingRate: 1,
				traces: { enabled: true, headSamplingRate: 0.05 },
			},
		},
	};
});
