// Whether Android lets Quipu read notifications. The person turns it on in Android's settings, so it
// is read again each time the app comes back.
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { isAccessEnabled } from "../../../modules/quipu-detection";

export function useAccess() {
	const [state, setState] = useState(() => ({ enabled: isAccessEnabled(), checks: 0 }));
	useEffect(() => {
		const subscription = AppState.addEventListener("change", (next) => {
			if (next !== "active") return;
			setState((s) => ({ enabled: isAccessEnabled(), checks: s.checks + 1 }));
		});
		return () => subscription.remove();
	}, []);
	/** `checks`: how many times the app came back, as from Android's settings. */
	return state;
}

/** These screens open from Ajustes. Also from a link, with nothing behind them. */
export function backToSettings() {
	router.dismissTo("/settings");
}
