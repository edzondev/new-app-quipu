import { useConvexConnectionState } from "convex/react";
import { useEffect, useState } from "react";

// A reconnect this quick shows nothing, so a flaky signal does not make the banner blink.
const OFFLINE_GRACE_MS = 2000;

/** When the connection to Convex dropped, once it has stayed down 2 s; null while connected or before ever connecting. */
export function useOfflineSince(): number | null {
	const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
	const down = hasEverConnected && !isWebSocketConnected;
	const [since, setSince] = useState<number | null>(null);

	useEffect(() => {
		if (!down) return;
		// The data on screen is from the last moment it was connected: just now.
		const lostAt = Date.now();
		const timer = setTimeout(() => setSince(lostAt), OFFLINE_GRACE_MS);
		return () => {
			clearTimeout(timer);
			setSince(null);
		};
	}, [down]);

	return since;
}
