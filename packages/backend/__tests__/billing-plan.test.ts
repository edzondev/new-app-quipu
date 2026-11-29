import { expect, test } from "vitest";
import { isOwnPurchase, type PlusStatus, planCard, planRowLine } from "../shared/billing";

const TODAY = "2026-11-11";
const at = (iso: string) => Date.parse(iso);
// 03:00Z is still the evening before in Lima.
const LIMA_19_NOV = at("2026-11-20T03:00:00Z");
const PORTAL = "Administrar suscripción";
const PLANS = "plans";
const GONE = "Tu Plus terminó. Lo de Plus queda en solo lectura; tus datos no se borran.";
const NEXT_YEAR = at("2027-11-10T15:00:00Z");
const POLAR = { source: "polar", sku: null } as const;
const PLAY = { source: "play", sku: "quipu_plus" } as const;
const PLAY_ON_WEB = "Pagas con Google Play. Cambia o cancela desde Quipu en tu Android.";

type Paid = Extract<PlusStatus, { kind: "paid" }>;
const paid = (over: Partial<Paid> = {}): PlusStatus => ({
	kind: "paid",
	...POLAR,
	interval: "year",
	amountCents: 8990,
	renewsAt: NEXT_YEAR,
	...over,
});

const cases: [PlusStatus, string, string, unknown][] = [
	[{ kind: "free" }, "Gratis", "Sin límite de tiempo.", { label: "Ver Plus", to: PLANS }],
	[
		paid(),
		"Plus anual",
		"S/ 89.90 al año · Renueva el 10 nov 2027.",
		{ label: PORTAL, to: "portal" },
	],
	[
		paid({ interval: "month", amountCents: 1290, renewsAt: at("2026-12-01T15:00:00Z") }),
		"Plus mensual",
		"S/ 12.90 al mes · Renueva el 1 dic.",
		{ label: PORTAL, to: "portal" },
	],
	[
		{ kind: "ending", ...POLAR, interval: "year", endsAt: LIMA_19_NOV },
		"Plus anual",
		"Se cancela el 19 nov. Sigues con Plus hasta entonces.",
		{ label: PORTAL, to: "portal" },
	],
	[
		{ kind: "pastDue", ...POLAR, interval: "month" },
		"Plus mensual",
		"No pudimos cobrar tu pago. Actualiza tu tarjeta para seguir con Plus.",
		{ label: "Actualizar pago", to: "portal" },
	],
	[
		{ kind: "household", payerName: "Renzo" },
		"Plus del hogar",
		"Renzo paga Quipu Plus. Tú entras gratis.",
		null,
	],
	[{ kind: "lapsed", payerIsMe: true }, "Gratis", GONE, { label: "Renovar Plus", to: PLANS }],
	[{ kind: "lapsed", payerIsMe: false }, "Gratis", GONE, { label: "Pagar yo", to: PLANS }],
];

test.each(cases)("%j: one title, one line, at most one action", (status, title, line, action) => {
	expect(planCard(status, TODAY, "web")).toEqual({ title, line, action });
	expect(planCard(status, TODAY, "android")).toEqual({ title, line, action });
});

test("in the Android app a Play plan reads like a Polar one and its button opens the store", () => {
	expect(planCard(paid(PLAY), TODAY, "android")).toEqual({
		title: "Plus anual",
		line: "S/ 89.90 al año · Renueva el 10 nov 2027.",
		action: { label: PORTAL, to: "store" },
	});
	expect(
		planCard({ kind: "ending", ...PLAY, interval: "month", endsAt: LIMA_19_NOV }, TODAY, "android"),
	).toMatchObject({
		line: "Se cancela el 19 nov. Sigues con Plus hasta entonces.",
		action: { to: "store" },
	});
	expect(
		planCard({ kind: "pastDue", ...PLAY, interval: "month" }, TODAY, "android").action,
	).toEqual({ label: "Actualizar pago", to: "store" });
});

test("with no interval or amount from Play, the plan is Quipu Plus and still says when it renews", () => {
	expect(planCard(paid({ ...PLAY, interval: null, amountCents: null }), TODAY, "android")).toEqual({
		title: "Quipu Plus",
		line: "Renueva el 10 nov 2027.",
		action: { label: PORTAL, to: "store" },
	});
});

test("on the web a Play plan only says where it is paid, with no button", () => {
	const play: PlusStatus[] = [
		paid(PLAY),
		{ kind: "ending", ...PLAY, interval: "year", endsAt: LIMA_19_NOV },
		{ kind: "pastDue", ...PLAY, interval: "year" },
	];
	for (const status of play) {
		expect(planCard(status, TODAY, "web")).toEqual({
			title: "Plus anual",
			line: PLAY_ON_WEB,
			action: null,
		});
	}
});

test("what is missing is left out, never shown as a dash", () => {
	expect(planCard(paid({ interval: null }), TODAY, "web")).toMatchObject({
		title: "Quipu Plus",
		line: "Renueva el 10 nov 2027.",
	});
	expect(planCard(paid({ amountCents: null }), TODAY, "web").line).toBe("Renueva el 10 nov 2027.");
	expect(planCard(paid({ renewsAt: null }), TODAY, "web").line).toBe("S/ 89.90 al año.");
	expect(planCard(paid({ amountCents: null, renewsAt: null }), TODAY, "web").line).toBe("");
	expect(
		planCard({ kind: "ending", ...POLAR, interval: null, endsAt: null }, TODAY, "web"),
	).toMatchObject({
		title: "Quipu Plus",
		line: "Se cancela al terminar el periodo. Sigues con Plus hasta entonces.",
	});
});

test("the Ajustes row says Activo for a paid plan and the card title for the rest", () => {
	expect(planRowLine(paid(), TODAY)).toBe("Activo · se renueva el 10 nov 2027");
	expect(planRowLine(paid({ renewsAt: null }), TODAY)).toBe("Activo");
	expect(planRowLine({ kind: "household", payerName: "Renzo" }, TODAY)).toBe("Plus del hogar");
	expect(planRowLine({ kind: "free" }, TODAY)).toBe("Gratis");
	expect(planRowLine({ kind: "pastDue", ...POLAR, interval: "year" }, TODAY)).toBe("Plus anual");
});

test("only a subscription of one's own confirms a purchase", () => {
	const own: PlusStatus[] = [
		paid(),
		{ kind: "ending", ...POLAR, interval: null, endsAt: null },
		{ kind: "pastDue", ...PLAY, interval: null },
	];
	const other: PlusStatus[] = [
		{ kind: "household", payerName: "Renzo" },
		{ kind: "lapsed", payerIsMe: true },
		{ kind: "free" },
	];
	expect(own.map(isOwnPurchase)).toEqual([true, true, true]);
	expect(other.map(isOwnPurchase)).toEqual([false, false, false]);
});
