import { beforeEach, vi } from "vitest";
import { resetOpenAI } from "./__tests__/openai-mock";

process.env.SITE_URL = "http://localhost:3000";
process.env.OTP_DELIVERY = "log";
process.env.CONVEX_CLOUD_URL = "http://127.0.0.1:3210";
process.env.OPENAI_API_KEY = "test";
process.env.REVENUECAT_WEBHOOK_SECRET = "rc-test-secret";

// No test calls OpenAI: the ones that need an answer say it with __tests__/openai-mock.ts.
vi.mock("@ai-sdk/openai", () => import("./__tests__/openai-mock"));
beforeEach(resetOpenAI);
