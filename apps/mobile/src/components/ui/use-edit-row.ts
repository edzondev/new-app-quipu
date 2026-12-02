import { useState } from "react";
import { useCloseScreen } from "./full-screen-form";

/**
 * For a form screen that edits one row of a list the previous screen already loaded. `found` is the row in
 * the live list; `gone` says it is no longer there (deleted here or elsewhere), which closes the screen.
 * The last row found stays while the screen slides away, so the form does not blank out under it.
 */
export function useEditRow<T>(found: T | null, gone: boolean) {
	const close = useCloseScreen(gone);
	const [lastFound, setLastFound] = useState(found);
	if (found !== null && found !== lastFound) setLastFound(found);
	return { row: found ?? lastFound, close };
}
