// What the detection screens show of a bank, and when its notice came. Apart so Vitest can run it.

/** «ahora mismo», «hace 2 min», «hace 3 h», «hace 2 días»: how long ago the bank posted it. */
export function ago(at: number, now: number): string {
	const minutes = Math.floor((now - at) / 60_000);
	if (minutes < 1) return "ahora mismo";
	if (minutes < 60) return `hace ${minutes} min`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `hace ${hours} h`;
	const days = Math.floor(hours / 24);
	return days === 1 ? "hace 1 día" : `hace ${days} días`;
}

/** q-appi: the bank's letter on its color, 36 px in «Tus bancos» and 24 px over the sheet. */
const BADGE = {
	savings: "size-9 items-center justify-center rounded-[10px] bg-envelope-savings",
	needs: "size-9 items-center justify-center rounded-[10px] bg-envelope-needs",
	clay: "size-9 items-center justify-center rounded-[10px] bg-primary-strong",
};
const SMALL_BADGE = {
	savings: "size-6 items-center justify-center rounded-[7px] bg-envelope-savings",
	needs: "size-6 items-center justify-center rounded-[7px] bg-envelope-needs",
	clay: "size-6 items-center justify-center rounded-[7px] bg-primary-strong",
};

const CARDS = "Consumos con tarjeta";
const PLIN = "Consumos y Plin que recibes";

/** Plin has no app of its own: it comes inside BBVA, Interbank and Scotiabank. */
const LOOK: Record<string, { color: keyof typeof BADGE; sub: string }> = {
	"com.bcp.bank.bcp": { color: "needs", sub: CARDS },
	"com.bcp.innovacxion.yapeapp": { color: "clay", sub: "Yapeos que recibes" },
	"pe.com.interbank.mobilebanking": { color: "savings", sub: PLIN },
	"pe.com.scotiabank.blpm.android.client": { color: "clay", sub: PLIN },
	"com.bbva.nxt_peru": { color: "needs", sub: PLIN },
	"pe.com.bn.app.bancodelanacion": { color: "savings", sub: CARDS },
	"pe.com.banbif.pnappmobile": { color: "needs", sub: CARDS },
	"pe.pichincha.bm": { color: "savings", sub: CARDS },
	"com.cmac.cajamovilaqp": { color: "clay", sub: CARDS },
};

export function bankLook(packageName: string, name: string) {
	const { color, sub } = LOOK[packageName] ?? { color: "needs", sub: CARDS };
	return { letter: name.charAt(0), badge: BADGE[color], smallBadge: SMALL_BADGE[color], sub };
}
