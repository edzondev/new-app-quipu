import { type Infer, v } from "convex/values";
import { formatCents } from "./budget";
import { formatPastDay, getLimaDate } from "./dates";
import { safeRedirect } from "./household";

export const NEED_PLUS = "Esto requiere Quipu Plus.";

export const FREE_PERSONAL_GOAL_CAP = 2;

export const intervalValidator = v.union(v.literal("month"), v.literal("year"));
export type Interval = Infer<typeof intervalValidator>;

export function toInterval(recurringInterval: string | null | undefined) {
	return recurringInterval === "month" || recurringInterval === "year" ? recurringInterval : null;
}

/** Where the Plus a person ever had came from. */
export type PlusHistory = "none" | "paid";

const interval = v.union(intervalValidator, v.null());
const orNull = v.union(v.number(), v.null());

export const plusSourceValidator = v.union(v.literal("polar"), v.literal("play"));
export type PlusSource = Infer<typeof plusSourceValidator>;

// Where one's own subscription is paid. `sku` is the Play subscription id, for its management page; null for Polar.
const paidWith = { source: plusSourceValidator, sku: v.union(v.string(), v.null()) };

/** What billing.status returns: no Polar ids, and of the partner only a first name. */
export const plusStatusValidator = v.union(
	v.object({ kind: v.literal("free") }),
	v.object({
		kind: v.literal("paid"),
		...paidWith,
		interval,
		amountCents: orNull,
		renewsAt: orNull,
	}),
	v.object({
		kind: v.literal("ending"),
		...paidWith,
		interval,
		endsAt: orNull,
	}),
	v.object({ kind: v.literal("pastDue"), ...paidWith, interval }),
	v.object({ kind: v.literal("household"), payerName: v.string() }),
	v.object({ kind: v.literal("lapsed"), payerIsMe: v.boolean() }),
);
export type PlusStatus = Infer<typeof plusStatusValidator>;

/** A Plus plan as billing.offer returns it: the one definition, for the validator and the type. */
export const offerValidator = v.object({
	productId: v.string(),
	interval: intervalValidator,
	prices: v.array(v.object({ currency: v.string(), amountCents: v.number() })),
});
export type Offer = Infer<typeof offerValidator>;

export function findOffer<T extends Offer>(offers: T[], interval: Interval, currency: string) {
	return offers.find(
		(offer) =>
			offer.interval === interval && offer.prices.some((price) => price.currency === currency),
	);
}

export function planPrices(offers: Offer[]): Record<Interval, number | null> {
	const pen = (interval: Interval) =>
		findOffer(offers, interval, "pen")?.prices.find((price) => price.currency === "pen")
			?.amountCents ?? null;
	return { month: pen("month"), year: pen("year") };
}

export function annualSavings(prices: Record<Interval, number | null>) {
	if (prices.month === null || prices.year === null) return null;
	const savings = 12 * prices.month - prices.year;
	return savings > 0 ? savings : null;
}

/** A store price in soles, in céntimos; null in any other currency, since it is shown with an S/. */
export function solesToCents(currency: string | null, price: number) {
	return currency === "PEN" ? Math.round(price * 100) : null;
}

export function monthlyEquivalent(yearCents: number) {
	return Math.round(yearCents / 12);
}

const MAX_RETURN_PATH = 512;

/**
 * An absolute URL on the site for a path the client sent. Only internal paths: whatever the
 * browser would read as another host (like "/\t/evil.com", which becomes "//evil.com") goes to Inicio.
 */
export function returnUrl(siteUrl: string, path: string, params: Record<string, string> = {}) {
	const { origin } = new URL(siteUrl);
	const parsed = new URL(path.length > MAX_RETURN_PATH ? "/home" : safeRedirect(path), origin);
	const url = parsed.origin === origin ? parsed : new URL("/home", origin);
	for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
	return url.toString();
}

const MONTH_OR_YEAR = { month: "al mes", year: "al año" };
const PLUS_TITLE = { month: "Plus mensual", year: "Plus anual" };

// portal: Polar's customer portal. store: Google Play's subscriptions page, only in the Android app.
type PlanAction = { label: string; to: "plans" | "portal" | "store" };
export type PlanCard = { title: string; line: string; action: PlanAction | null };
export type PlanSurface = "web" | "android";

const plans = (label: string): PlanAction => ({ label, to: "plans" });

const manage = (source: PlusSource, label: string): PlanAction => ({
	label,
	to: source === "play" ? "store" : "portal",
});

const PLAY_ON_WEB = "Pagas con Google Play. Cambia o cancela desde Quipu en tu Android.";

const limaDay = (ms: number, today: string) => formatPastDay(getLimaDate(new Date(ms)), today);

/**
 * Everything PW2, K2 and the Ajustes row say about a plan: one title, one line, at most one action.
 * Quipu never changes or cancels a plan itself: the action only takes the person where it is done.
 * A Play subscription is managed from the Android app, so the web only says where it is paid.
 */
export function planCard(status: PlusStatus, today: string, surface: PlanSurface): PlanCard {
	const plusTitle = (interval: Interval | null) => (interval ? PLUS_TITLE[interval] : "Quipu Plus");
	if (isOwnPurchase(status) && status.source === "play" && surface === "web") {
		return { title: plusTitle(status.interval), line: PLAY_ON_WEB, action: null };
	}
	switch (status.kind) {
		case "free":
			return { title: "Gratis", line: "Sin límite de tiempo.", action: plans("Ver Plus") };
		case "paid": {
			const parts = [
				status.amountCents !== null && status.interval
					? `S/ ${formatCents(status.amountCents)} ${MONTH_OR_YEAR[status.interval]}`
					: null,
				status.renewsAt === null ? null : `Renueva el ${limaDay(status.renewsAt, today)}`,
			].filter(Boolean);
			return {
				title: plusTitle(status.interval),
				line: parts.length > 0 ? `${parts.join(" · ")}.` : "",
				action: manage(status.source, "Administrar suscripción"),
			};
		}
		case "ending":
			return {
				title: plusTitle(status.interval),
				line: `${status.endsAt === null ? "Se cancela al terminar el periodo." : `Se cancela el ${limaDay(status.endsAt, today)}.`} Sigues con Plus hasta entonces.`,
				action: manage(status.source, "Administrar suscripción"),
			};
		case "pastDue":
			return {
				title: plusTitle(status.interval),
				line: "No pudimos cobrar tu pago. Actualiza tu tarjeta para seguir con Plus.",
				action: manage(status.source, "Actualizar pago"),
			};
		case "household":
			return {
				title: "Plus del hogar",
				line: `${status.payerName} paga Quipu Plus. Tú entras gratis.`,
				action: null,
			};
		case "lapsed":
			return {
				title: "Gratis",
				line: "Tu Plus terminó. Lo de Plus queda en solo lectura; tus datos no se borran.",
				action: plans(status.payerIsMe ? "Renovar Plus" : "Pagar yo"),
			};
	}
}

/** The second line of the «Quipu Plus» row in Ajustes: the plan title, but a paid plan says it is active. */
export function planRowLine(status: PlusStatus, today: string) {
	// The title reads the same on every surface.
	if (status.kind !== "paid") return planCard(status, today, "web").title;
	return status.renewsAt === null
		? "Activo"
		: `Activo · se renueva el ${limaDay(status.renewsAt, today)}`;
}

/** The checkout is confirmed by a subscription of one's own: not the partner's Plus. */
export function isOwnPurchase(
	status: PlusStatus,
): status is Extract<PlusStatus, { kind: "paid" | "ending" | "pastDue" }> {
	return status.kind === "paid" || status.kind === "ending" || status.kind === "pastDue";
}
