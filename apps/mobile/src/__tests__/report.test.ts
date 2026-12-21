import { beforeEach, expect, it, vi } from "vitest";

const mutation = vi.hoisted(() => vi.fn());
vi.mock("expo-constants", () => ({ default: { expoConfig: { version: "1.0.0" } } }));
vi.mock("expo-updates", () => ({ updateId: null }));
vi.mock("convex/browser", () => ({
	ConvexHttpClient: class {
		mutation = mutation;
	},
}));
vi.stubEnv("EXPO_PUBLIC_CONVEX_URL", "https://example.convex.cloud");
vi.stubGlobal("__DEV__", false);

const { describe: describeError, report } = await import("@/lib/report");

beforeEach(() => {
	mutation.mockReset();
});

it.each([
	[new TypeError("Network request failed"), "TypeError: Network request failed"],
	[{ status: 500, statusText: "Internal" }, "500"],
	[{ status: 400, code: "INVALID_OTP", message: "Invalid OTP" }, "400 INVALID_OTP Invalid OTP"],
	[
		"[CONVEX M(cycles:ensureOpen)] Server Error\n  Called by client",
		"[CONVEX M(cycles:ensureOpen)] Server Error",
	],
	[undefined, "undefined"],
	[{}, "sin detalle"],
])("describes %j", (error, text) => {
	expect(describeError(error)).toBe(text);
});

it("leaves out the email and what the person wrote", () => {
	expect(describeError(new Error("User ana@correo.pe not found"))).toBe(
		"Error: User [correo] not found",
	);
	const convex =
		'undefined is not a valid Convex value (present at path .note in original object {"concept":"taxi","amountCents":1250})';
	expect(describeError(new Error(convex))).not.toMatch(/taxi|1250/);
});

it("does not fail when the report cannot be sent", async () => {
	mutation.mockRejectedValue(new Error("offline"));
	expect(() => report("token", "500")).not.toThrow();
	await Promise.resolve();
	expect(mutation).toHaveBeenCalledOnce();
});
