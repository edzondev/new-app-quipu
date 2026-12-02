import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useEditRow } from "@/components/ui/use-edit-row";
import { parseDetected } from "@/features/detection/params";
import type { Space } from "@/features/household/space";
import { canEdit } from "@/features/movements/movement-rows";
import { RegisterForm } from "./register-form";

/**
 * Reads the cache that Inicio and Movimientos already filled, with the same keys: it opens no cycle and
 * waits for nothing. The form shows at once and the numbers fill in. Only an edit needs its row first.
 */
export function RegisterScreen() {
	const params = useLocalSearchParams();
	const space: Space = params.space === "household" ? "household" : "personal";
	const detected = parseDetected(params);
	const editId = typeof params.edit === "string" ? params.edit : null;
	// The day is read once, when the screen opens: a change underneath must not wipe what is typed.
	const [today] = useState(getLimaDate);
	const args = { space, today };
	const { data: home } = useQuery(convexQuery(api.balances.getHome, args));
	const { data: household } = useQuery(convexQuery(api.household.get, {}));
	const { data: list } = useQuery(convexQuery(api.transactions.list, editId ? args : "skip"));

	const found = list?.rows.find((row) => row.id === editId && canEdit(row, space)) ?? null;
	// Gone (just deleted here, or from another device) or not editable: the screen closes.
	const { row: editing, close } = useEditRow(
		found,
		editId !== null && list !== undefined && !found,
	);
	// The row is still loading: nothing to edit yet.
	if (editId !== null && !editing) return null;

	return (
		<RegisterForm
			space={space}
			key={`${detected?.cents}-${detected?.merchant}-${editing?.id}`}
			home={home}
			household={household}
			today={today}
			detected={detected}
			editing={editing}
			onClose={close}
		/>
	);
}
