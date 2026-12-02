import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useEditRow } from "@/components/ui/use-edit-row";
import { CommitmentForm } from "./commitment-form";

/**
 * Reads the cache that Compromisos already filled, with the same key: it opens no cycle and waits for
 * nothing. Only an edit needs its row first.
 */
export function CommitmentScreen() {
	const params = useLocalSearchParams();
	const space = params.space === "household" ? "household" : "personal";
	const editId = typeof params.edit === "string" ? params.edit : null;
	// The day is read once, when the screen opens: a change underneath must not wipe what is typed.
	const [today] = useState(getLimaDate);
	const { data: list } = useQuery(convexQuery(api.commitments.list, { space, today }));

	const found = list?.items.find((row) => row.id === editId && row.status !== "paid") ?? null;
	// Gone (just deleted here, or from another device) or already paid: the screen closes.
	const { row: item, close } = useEditRow(found, editId !== null && list !== undefined && !found);
	// The row is still loading: nothing to edit yet.
	if (editId !== null && !item) return null;

	return <CommitmentForm key={item?.id} space={space} item={item} today={today} onClose={close} />;
}
