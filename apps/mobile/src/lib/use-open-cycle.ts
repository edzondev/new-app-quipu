import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/format";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

// Lima is UTC-5 with no DST, as on the web.
function useLimaDate() {
	const [today, setToday] = useState(() => getLimaDate());
	// A timer to midnight falls behind while the phone sleeps: the day is read each minute, and on return.
	useEffect(() => {
		const read = () => setToday(getLimaDate());
		const timer = setInterval(read, 60_000);
		const back = AppState.addEventListener("change", read);
		return () => {
			clearInterval(timer);
			back.remove();
		};
	}, []);
	return today;
}

/**
 * Today's Lima date once its cycle is open, or null while it opens. Opens it again when the day
 * changes. A failure goes to the route's ErrorBoundary.
 */
export function useOpenCycle(): string | null {
	const today = useLimaDate();
	const ensureOpen = useMutation(api.cycles.ensureOpen);
	const [openDay, setOpenDay] = useState<string | null>(null);
	const [failure, setFailure] = useState<{ error: unknown } | null>(null);
	useEffect(() => {
		let live = true;
		ensureOpen({}).then(
			() => live && setOpenDay(today),
			(error: unknown) => live && setFailure({ error }),
		);
		return () => {
			live = false;
		};
	}, [ensureOpen, today]);
	if (failure) throw failure.error;
	return openDay === today ? today : null;
}
