import { convexQuery } from "@convex-dev/react-query";
import { api } from "@quipu/backend/convex/_generated/api";
import type { PlusStatus } from "@quipu/backend/shared/billing";
import { useQuery } from "@tanstack/react-query";

export type PlusFeature = "space" | "banks" | "goals" | "report";

export const FREE_BANKS = 2;

export const PLUS_ROWS: { id: PlusFeature; title: string; detail: string | null }[] = [
	{ id: "space", title: "Nuestro espacio", detail: "Tu pareja entra gratis." },
	{ id: "banks", title: "Más de 2 bancos", detail: "Solo en Android." },
	{ id: "goals", title: "Más de 2 metas", detail: "El fondo no cuenta." },
	{ id: "report", title: "Informe completo de Progreso con PDF y Excel", detail: null },
];

export const FEATURE_OFFERS: Record<
	PlusFeature,
	{ title: string; subtitle: string; points: { title: string; detail: string }[] }
> = {
	space: {
		title: "Nuestro espacio es de Plus",
		subtitle: "Lleven los gastos de casa en un espacio para dos.",
		points: [
			{
				title: "Invita a tu pareja.",
				detail: "Si te suscribes, solo tú pagas. Tu pareja entra gratis.",
			},
			{
				title: "Lo personal sigue privado.",
				detail: "Comparten solo lo de Nuestro espacio.",
			},
		],
	},
	goals: {
		title: "Más de 2 metas es de Plus",
		subtitle: "Añade otra meta de ahorro con Quipu Plus.",
		points: [{ title: "Más espacio para tus metas.", detail: "El fondo de emergencia no cuenta." }],
	},
	banks: {
		title: "Más de 2 bancos es de Plus",
		subtitle: "Añade otro banco en la app de Android.",
		points: [{ title: "Más de 2 bancos.", detail: "Solo en Android." }],
	},
	report: {
		title: "Progreso completo es de Plus",
		subtitle: "Compara tus ciclos y mira qué cambió.",
		points: [{ title: "Compara tus ciclos.", detail: "Revisa tu progreso entre un ciclo y otro." }],
	},
};

/** Who has Plus, from Convex and pushed by its websocket. Undefined while it loads. */
export function usePlus() {
	const profile = useQuery(convexQuery(api.profiles.myProfile, {}));
	const status = useQuery(convexQuery(api.billing.status, {}));
	return {
		hasPlus: profile.data?.hasPlus,
		userId: profile.data?.userId,
		status: status.data ?? undefined,
	};
}

/** Only who has no Plus of any kind may buy it: a second subscription would charge twice. */
export function canBuy(status: PlusStatus) {
	return status.kind === "free" || status.kind === "lapsed";
}

type StoreProduct = { price: number; priceString: string; currencyCode: string };

/** A plan's price as the store shows it; in céntimos only when it is in soles, to work out savings. */
export function storePrice(product: StoreProduct | null | undefined) {
	if (!product) return null;
	return {
		label: product.priceString,
		cents: product.currencyCode === "PEN" ? Math.round(product.price * 100) : null,
	};
}
