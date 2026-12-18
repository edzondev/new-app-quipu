import { useEffect, useState } from "react";

/** Keeps only the last call, and runs it once `ms` pass without another. */
export function createDebounce(ms: number) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pending: (() => void) | undefined;

	function cancel() {
		clearTimeout(timer);
		pending = undefined;
	}

	/** Runs what is waiting now. Without anything waiting, it does nothing. */
	function flush() {
		const call = pending;
		cancel();
		call?.();
	}

	function run(call: () => void) {
		cancel();
		pending = call;
		timer = setTimeout(flush, ms);
	}

	return { run, flush, cancel };
}

/** `createDebounce` for a component: what is still waiting when it closes never runs. */
export function useDebounce(ms: number) {
	const [debounce] = useState(() => createDebounce(ms));
	useEffect(() => debounce.cancel, [debounce]);
	return debounce;
}
