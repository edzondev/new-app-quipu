import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import { useQuery } from "@tanstack/react-query";
import { createContext, type ReactNode, use, useState } from "react";
import type { Space } from "@/features/household/space";

type SpaceState = {
	space: Space;
	setSpace: (space: Space) => void;
	/** «Nuestro espacio» is picked but does not exist yet: the tabs show J1 in its place. */
	needsHousehold: boolean;
	/** Personal is picked but Primeros pasos is not done: its cycle cannot open, the tabs show EmptyPersonal. */
	needsPlan: boolean;
	readOnly: boolean;
};

const SpaceContext = createContext<SpaceState | null>(null);

export function SpaceProvider({
	initialSpace,
	hasHousehold,
	hasPlan,
	children,
}: {
	initialSpace: Space;
	hasHousehold: boolean;
	hasPlan: boolean;
	children: ReactNode;
}) {
	const [space, setSpace] = useState(initialSpace);
	const [hadHousehold, setHadHousehold] = useState(hasHousehold);
	const { data: household } = useQuery(convexQuery(api.household.get, {}));

	// Left Nuestro espacio (here or on another device): back to Personal, set during render.
	if (hadHousehold !== hasHousehold) {
		setHadHousehold(hasHousehold);
		if (!hasHousehold && space === "household") setSpace("personal");
	}

	const readOnly = space === "household" && household?.plus.active === false;
	const needsHousehold = space === "household" && !hasHousehold;
	const needsPlan = space === "personal" && !hasPlan;

	return (
		<SpaceContext value={{ space, setSpace, needsHousehold, needsPlan, readOnly }}>
			{children}
		</SpaceContext>
	);
}

export function useSpace() {
	const state = use(SpaceContext);
	if (!state) throw new Error("useSpace needs a SpaceProvider above it.");
	return state;
}
