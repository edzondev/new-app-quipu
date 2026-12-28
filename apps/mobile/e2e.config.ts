import { expoSimulators } from "@e2e-dev/eas";
import { mobile } from "@e2e-dev/mobile";
import { mobileTools } from "@e2e-dev/mobile/tools";
import type { E2EConfig } from "e2e";
import { chatgpt } from "e2e/oauth/chatgpt";

// The emulator runs on Expo Simulators: it installs the EAS build named by E2E_ANDROID_BUILD_ID
// (`eas build --platform android --profile e2e`) and stops when the run ends.
const android = mobile({
	platform: "android",
	device: expoSimulators({ buildId: process.env.E2E_ANDROID_BUILD_ID }),
	videoTouches: false,
});

export default {
	// Your ChatGPT subscription serves the model; sign in once with `e2e login openai`, `e2e models openai` lists the ids.
	agents: {
		default: {
			model: chatgpt("gpt-6-luna"),
			system:
				"You are a thorough visual QA agent for Quipu, a Spanish personal finance app. Compare what the screen shows with the design described in each step, and fail on anything extra, missing or misplaced.",
			tools: mobileTools(android),
		},
	},
	targets: [
		{
			name: "android",
			engine: android,
			app: { bundleId: "com.quipu.finance", permissions: { microphone: "grant" } },
		},
	],
	workers: 1,
	// Some flows ask the AI several times, or wait 90 s to come back with the same email.
	timeout: 300_000,
} satisfies E2EConfig;
