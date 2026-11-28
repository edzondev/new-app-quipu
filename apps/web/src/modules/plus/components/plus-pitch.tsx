import type { PlusHistory } from "@quipu/backend/shared/billing";
import { ShieldCheck, Target, Users } from "lucide-react";
import { type ComponentProps, useRef } from "react";
import { Button } from "#/components/ui/button";
import {
	PLUS_CARD_BUTTON as BIG,
	PlusCard,
	PlusCardHeading,
	type PlusRow,
	PlusRows,
} from "./plus-card";
import type { PlusFeature } from "./plus-features";

const PITCH: Record<PlusFeature, { title: string; description: string; rows: PlusRow[] }> = {
	household: {
		title: "Nuestro espacio es de Plus",
		description: "Lleven los gastos de casa en un espacio para dos.",
		rows: [
			{
				Icon: Users,
				name: "Invita a tu pareja.",
				detail: "Si te suscribes, solo tú pagas. Tu pareja entra gratis.",
			},
			{
				Icon: ShieldCheck,
				name: "Lo personal sigue privado.",
				detail: "Comparten solo lo de Nuestro espacio.",
			},
		],
	},
	goals: {
		title: "Más de 2 metas es de Plus",
		description: "Añade otra meta de ahorro con Quipu Plus.",
		rows: [
			{
				Icon: Target,
				name: "Más espacio para tus metas.",
				detail: "El fondo de emergencia no cuenta.",
			},
		],
	},
};

/** T1: a Plus feature was asked for. After a lapsed Plus, the same card says it ended. */
export function PlusPitch({
	feature,
	plusHistory,
	onPlans,
	onDismiss,
	finalFocus,
}: {
	feature: PlusFeature;
	plusHistory: PlusHistory;
	onPlans: () => void;
	onDismiss: () => void;
	finalFocus: ComponentProps<typeof PlusCard>["finalFocus"];
}) {
	const { title, description, rows } = PITCH[feature];
	const titleRef = useRef<HTMLHeadingElement>(null);
	return (
		<PlusCard initialFocus={titleRef} finalFocus={finalFocus}>
			<PlusCardHeading
				pill="Plus"
				title={title}
				description={
					plusHistory === "paid"
						? "Tu Quipu Plus terminó. Suscríbete para seguir usando esta función."
						: description
				}
				titleRef={titleRef}
			/>
			<PlusRows rows={rows} />
			<div className="mt-6 grid gap-2.5">
				<Button size="xl" className={BIG} onClick={onPlans}>
					Suscribirme
				</Button>
				<Button size="xl" variant="outline" className={BIG} onClick={onDismiss}>
					Ahora no
				</Button>
			</div>
		</PlusCard>
	);
}
