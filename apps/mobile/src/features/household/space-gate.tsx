import type { ReactNode } from "react";
import { EmptyPersonal } from "@/features/home/empty-personal";
import { EmptyHousehold } from "@/features/household/empty-household";
import { useSpace } from "@/features/household/space-context";

/** What every tab shows when the chosen space cannot open a cycle yet: J1 or Primeros pasos, in place of its body. */
export function SpaceGate({ children }: { children: ReactNode }) {
	const { needsHousehold, needsPlan } = useSpace();

	if (needsHousehold) return <EmptyHousehold />;
	if (needsPlan) return <EmptyPersonal />;
	return children;
}
