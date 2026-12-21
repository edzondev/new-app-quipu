import { ConvexError } from "convex/values";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hideToast, readToast, showToast, undoToast } from "@/lib/toast";

// It reaches expo-*, which Node cannot run.
vi.mock("@/lib/report", () => ({ report: vi.fn() }));

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	hideToast();
	vi.useRealTimers();
});

test("leaves on its own after 4.5 s, counted from the last notice", () => {
	showToast("Meta creada: Viaje");
	vi.advanceTimersByTime(4_000);
	showToast("Sobres actualizados");
	vi.advanceTimersByTime(4_000);
	expect(readToast()?.text).toBe("Sobres actualizados");
	vi.advanceTimersByTime(500);
	expect(readToast()).toBeNull();
});

test("touching «Deshacer» twice undoes once", async () => {
	let finish = () => {};
	const undo = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
	showToast("Taxi eliminado", undo);
	const first = undoToast();
	await undoToast();
	expect(readToast()).toMatchObject({ text: "Taxi eliminado", undo: undefined });
	finish();
	await first;
	expect(undo).toHaveBeenCalledTimes(1);
	expect(readToast()).toBeNull();
});

test("when it fails, the notice says why and «Deshacer» can be touched again", async () => {
	const undo = vi
		.fn()
		.mockRejectedValueOnce(new ConvexError("Sin conexión. Inténtalo cuando vuelva."))
		.mockResolvedValueOnce(null);
	showToast("Taxi eliminado", undo);
	await undoToast();
	expect(readToast()).toMatchObject({
		text: "Sin conexión. Inténtalo cuando vuelva.",
		warn: true,
		undo,
	});
	await undoToast();
	expect(readToast()).toBeNull();
});

test("an undo that ends late does not take away a newer notice", async () => {
	let finish = () => {};
	showToast("Taxi eliminado", () => new Promise<void>((resolve) => (finish = resolve)));
	const undoing = undoToast();
	showToast("Sobres actualizados");
	finish();
	await undoing;
	expect(readToast()?.text).toBe("Sobres actualizados");
});
