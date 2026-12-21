import { useSyncExternalStore } from "react";

// The landing's own theme, as in the design: `data-theme` on <html>. It shares the app's key, and
// the app's "system" (or nothing saved) follows the device.
const STORAGE_KEY = "quipu-theme";

/** Runs inline in <head>, before the first paint, so a saved theme never flashes. */
export const LANDING_THEME_SCRIPT = `{let m=null;try{m=localStorage.getItem("${STORAGE_KEY}")}catch(e){}if(m!=="light"&&m!=="dark")m=null;document.documentElement.dataset.theme=m||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");}`;

const listeners = new Set<() => void>();

function isLight() {
	return document.documentElement.dataset.theme === "light";
}

function subscribe(onChange: () => void) {
	listeners.add(onChange);
	return () => listeners.delete(onChange);
}

/** True when the landing shows its light theme. The server renders the dark one. */
export function useLightTheme() {
	return useSyncExternalStore(subscribe, isLight, () => false);
}

export function toggleTheme() {
	const root = document.documentElement;
	const next = isLight() ? "dark" : "light";
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
		root.classList.add("swap");
		setTimeout(() => root.classList.remove("swap"), 350);
	}
	root.dataset.theme = next;
	// The rest of the app reads the `dark` class.
	root.classList.toggle("dark", next === "dark");
	try {
		localStorage.setItem(STORAGE_KEY, next);
	} catch {
		// Storage can be blocked; the theme still applies until the page closes.
	}
	for (const listener of listeners) listener();
}
