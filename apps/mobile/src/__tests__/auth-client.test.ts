import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	token: vi.fn(),
	notify: vi.fn(),
	isOffline: vi.fn(),
	report: vi.fn(),
}));
vi.mock("@better-auth/expo/client", () => ({ expoClient: vi.fn() }));
vi.mock("expo-secure-store", () => ({}));
vi.mock("better-auth/react", () => ({
	createAuthClient: () => ({ convex: { token: mocks.token }, $store: { notify: mocks.notify } }),
}));
vi.mock("@/lib/form", () => ({ isOffline: mocks.isOffline }));
vi.mock("@/lib/report", () => ({ report: mocks.report }));
vi.stubEnv("EXPO_PUBLIC_CONVEX_SITE_URL", "https://example.convex.site");

const { convexAuthClient } = await import("@/lib/auth-client");
const good = { data: { token: "jwt" }, error: null };
const failed = { data: null, error: { status: 500 } };

beforeEach(() => {
	vi.useFakeTimers();
	vi.resetAllMocks();
	mocks.isOffline.mockResolvedValue(false);
});
afterEach(() => {
	vi.useRealTimers();
});

it.each([
	["the server fails once", () => Promise.resolve(failed)],
	["one call does not get through", () => Promise.reject(new TypeError("Network request failed"))],
])("keeps the session when %s", async (_name, fail) => {
	mocks.token.mockImplementationOnce(fail).mockResolvedValue(good);
	const result = convexAuthClient.convex.token();
	await vi.advanceTimersByTimeAsync(2_000);
	expect(await result).toBe(good);
	expect(mocks.report).toHaveBeenCalledOnce();
});

it("gives up, instead of asking forever, when the server keeps failing", async () => {
	mocks.token.mockResolvedValue(failed);
	const result = convexAuthClient.convex.token();
	await vi.advanceTimersByTimeAsync(60_000);
	expect((await result).data).toBeNull();
	// On opening, Convex asks again right away: the person does not wait twice.
	expect((await convexAuthClient.convex.token()).data).toBeNull();
	expect(mocks.token).toHaveBeenCalledTimes(10);
	expect(mocks.report).toHaveBeenCalledOnce();
});

it("waits while the phone is offline and enters when the connection is back", async () => {
	mocks.isOffline.mockResolvedValue(true);
	mocks.token.mockRejectedValue(new TypeError("Network request failed"));
	const result = convexAuthClient.convex.token();
	await vi.advanceTimersByTimeAsync(120_000);
	mocks.token.mockResolvedValue(good);
	await vi.advanceTimersByTimeAsync(2_000);
	expect(await result).toBe(good);
});

it("closes at once with a 401, and asks for the session again", async () => {
	mocks.token.mockResolvedValue({ data: null, error: { status: 401 } });
	expect((await convexAuthClient.convex.token()).data).toBeNull();
	expect(mocks.token).toHaveBeenCalledOnce();
	expect(mocks.notify).toHaveBeenCalledWith("$sessionSignal");
	expect(mocks.report).not.toHaveBeenCalled();
});
