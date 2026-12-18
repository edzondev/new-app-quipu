import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
	test:
		mode === "eval"
			? // The real models: no mocks. The last try of a call can end at 30 s.
				{ environment: "node", include: ["__tests__/**/*.eval.ts"], testTimeout: 60_000 }
			: {
					environment: "edge-runtime",
					include: ["__tests__/**/*.test.ts"],
					setupFiles: ["./vitest.setup.ts"],
					testTimeout: 20_000,
				},
}));
