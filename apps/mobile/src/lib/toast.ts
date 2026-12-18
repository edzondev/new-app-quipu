// The dark notice with «Deshacer». There is one for the whole app, outside React: it stays up while
// you change tabs.
import { useSyncExternalStore } from "react";
import { errorText } from "./errors";

type Toast = { id: number; text: string; warn?: boolean; undo?: () => Promise<unknown> };

let toast: Toast | null = null;
let lastId = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** It leaves on its own after 4.5 s. */
function put(next: Toast | null) {
	clearTimeout(timer);
	toast = next;
	if (next) timer = setTimeout(hideToast, 4500);
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function readToast(): Toast | null {
	return toast;
}

export function useToast(): Toast | null {
	return useSyncExternalStore(subscribe, readToast);
}

export function showToast(text: string, undo?: () => Promise<unknown>) {
	put({ id: ++lastId, text, undo });
}

export function hideToast() {
	put(null);
}

/** «Deshacer». If it fails, the notice stays with the reason and can be touched again. */
export async function undoToast() {
	const shown = toast;
	if (!shown?.undo) return;
	// Without its button while it runs: a second touch would bring a deleted movement back twice.
	put({ ...shown, undo: undefined });
	try {
		await shown.undo();
	} catch (caught) {
		put({ ...shown, text: errorText(caught), warn: true });
		return;
	}
	if (toast?.id === shown.id) hideToast();
}
