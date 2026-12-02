import { type ReactNode, useEffect, useEffectEvent } from "react";

// O1: past this a load stops waiting. Convex never gives up on a query without network, so nothing else ends it.
const LOAD_TIMEOUT_MS = 8000;

/** Shows `children` (the skeleton) and calls `onTimeout` once it has been up for 8 s. */
export function LoadTimeout({
	onTimeout,
	children,
}: {
	onTimeout: () => void;
	children: ReactNode;
}) {
	const timeout = useEffectEvent(onTimeout);
	useEffect(() => {
		const timer = setTimeout(timeout, LOAD_TIMEOUT_MS);
		return () => clearTimeout(timer);
	}, []);
	return children;
}
