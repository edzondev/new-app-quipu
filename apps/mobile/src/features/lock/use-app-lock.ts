// Quipu's lock: the preference lives on this phone, and the system asks for the fingerprint, face or
// screen lock.
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { afterAuth, onStateChange } from "./lock-rules";

const KEY = "quipu.lock";

/** Read at once, so the first frame is already locked and shows nothing. */
function isLockOn(): boolean {
	return SecureStore.getItem(KEY) === "on";
}

function saveLock(on: boolean) {
	if (on) SecureStore.setItem(KEY, "on");
	else void SecureStore.deleteItemAsync(KEY);
}

/** The system's prompt, with the screen lock when the fingerprint or face fails. */
function authenticate() {
	return LocalAuthentication.authenticateAsync({
		promptMessage: "Desbloquear Quipu",
		disableDeviceFallback: false,
		requireConfirmation: false,
	});
}

/**
 * «Huella o rostro» in Ajustes. `usable`: the phone has a fingerprint, a face or a screen lock to ask
 * for; null while it is checked. Turning it on or off asks first that it is the person.
 */
export function useLockSetting() {
	const [on, setOn] = useState(isLockOn);
	const [usable, setUsable] = useState<boolean | null>(null);

	useEffect(() => {
		void LocalAuthentication.getEnrolledLevelAsync().then((level) =>
			setUsable(level !== LocalAuthentication.SecurityLevel.NONE),
		);
	}, []);

	async function toggle() {
		if (!(await authenticate()).success) return;
		saveLock(!on);
		setOn(!on);
	}

	return { on: on && usable !== false, usable, toggle };
}

/**
 * Locked on opening and on coming back after the grace, if the lock is on. It asks by itself once
 * each time; after a cancel, only «Desbloquear» asks again.
 */
export function useAppLock() {
	const [locked, setLocked] = useState(isLockOn);
	const leftAt = useRef<number | null>(null);
	const asking = useRef(false);

	function unlock() {
		if (asking.current) return;
		asking.current = true;
		void authenticate()
			.then((result) => {
				const after = afterAuth(result);
				if (after === "off") saveLock(false);
				if (after !== "locked") setLocked(false);
			})
			// Even if the system fails, «Desbloquear» can ask again.
			.finally(() => {
				asking.current = false;
			});
	}

	// It asks once on opening; then on coming back.
	useEffect(() => {
		// In the back Android shows no prompt and never answers: it asks on coming to the front.
		if (AppState.currentState !== "active") leftAt.current = 0;
		else if (isLockOn()) unlock();
		const subscription = AppState.addEventListener("change", (state) => {
			const next = onStateChange(state, {
				leftAt: leftAt.current,
				on: isLockOn(),
				asking: asking.current,
				now: Date.now(),
			});
			leftAt.current = next.leftAt;
			if (!next.lock) return;
			setLocked(true);
			unlock();
		});
		return () => subscription.remove();
	}, []);

	return { locked, unlock };
}
