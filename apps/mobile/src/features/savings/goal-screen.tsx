import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { getLimaDate } from "@quipu/backend/shared/dates";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useEditRow } from "@/components/ui/use-edit-row";
import { GoalForm } from "./goal-form";

/** Reads the cache that Ahorros already filled, with the same key. Only an edit needs its goal first. */
export function GoalScreen() {
	const params = useLocalSearchParams();
	const space = params.space === "household" ? "household" : "personal";
	const editId = typeof params.edit === "string" ? params.edit : null;
	// The day is read once, when the screen opens: a change underneath must not wipe what is typed.
	const [today] = useState(getLimaDate);
	const { data: goals } = useQuery(convexQuery(api.goals.list, { space }));

	const found = goals?.find((item) => item.id === editId) ?? null;
	// Gone (just deleted here, or from another device): the screen closes.
	const { row: goal, close } = useEditRow(found, editId !== null && goals !== undefined && !found);
	// The goal is still loading: nothing to edit yet.
	if (editId !== null && !goal) return null;

	return <GoalForm key={goal?.id} space={space} goal={goal} today={today} onClose={close} />;
}
