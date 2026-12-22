import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";
import { chatgpt } from "e2e/oauth/chatgpt";

export default {
	// Your ChatGPT subscription serves the model, as in apps/mobile: sign in once with `e2e login openai`.
	agents: {
		default: {
			model: chatgpt("gpt-6-luna"),
			system:
				"You are a thorough QA agent for Quipu, a Spanish personal finance app. Do only what each step asks, and fail on anything extra, missing or misplaced.",
		},
	},
	targets: [
		{
			name: "web",
			engine: web({ locale: "es-PE", timezoneId: "America/Lima" }),
			app: {
				// Better Auth only trusts the SITE_URL of the Convex deployment, so the address is fixed.
				url: "http://localhost:3000",
				command: {
					executable: "pnpm",
					args: ["dev"],
					reuseExisting: true,
					startupTimeout: 120_000,
					log: ".e2e/logs/app.log",
				},
			},
		},
	],
	workers: 3,
} satisfies E2EConfig;
