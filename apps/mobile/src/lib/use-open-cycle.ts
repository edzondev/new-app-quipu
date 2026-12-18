import { api } from "@quipu/backend/convex/_generated/api";
import { addDays, getLimaDate } from "@quipu/backend/shared/format";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";

// Lima is UTC-5 with no DST, as on the web.
function useLimaDate() {
	const [today, setToday] = useState(() => getLimaDate());
	useEffect(() => {
		const midnight = Date.parse(`${addDays(today, 1)}T05:00:00Z`);
		const timer = setTimeout(
			() => setToday(getLimaDate()),
			Math.max(0, midnight - Date.now()) + 50,
		);
		return () => clearTimeout(timer);
	}, [today]);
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
