import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createDebounce } from "@/lib/use-debounce";

describe("createDebounce", () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	test("several calls in a row run only the last one, after the pause", () => {
		const read = vi.fn();
		const debounce = createDebounce(1000);
		for (const line of ["t", "taxi", "taxi 12"]) {
			debounce.run(() => read(line));
			vi.advanceTimersByTime(999);
		}
		expect(read).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(read.mock.calls).toEqual([["taxi 12"]]);
	});

	test("flush runs what is waiting at once, and only once", () => {
		const read = vi.fn();
		const debounce = createDebounce(1000);
		debounce.run(read);
		debounce.flush();
		expect(read).toHaveBeenCalledTimes(1);
		debounce.flush();
		vi.advanceTimersByTime(5000);
		expect(read).toHaveBeenCalledTimes(1);
	});

	test("cancel drops what is waiting, and it can be used again", () => {
		const read = vi.fn();
		const debounce = createDebounce(1000);
		debounce.run(read);
		debounce.cancel();
		debounce.flush();
		vi.advanceTimersByTime(5000);
		expect(read).not.toHaveBeenCalled();
		debounce.run(read);
		vi.advanceTimersByTime(1000);
		expect(read).toHaveBeenCalledTimes(1);
	});
});
