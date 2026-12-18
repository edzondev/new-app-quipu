// Test data until the screens connect to Convex: the example account of the design's prototype,
// kept in memory. Nothing here is saved; reopening the app starts again at Bienvenida.
import { useSyncExternalStore } from "react";
import type { Envelope } from "./budget";

/** A spend from an envelope, income for this cycle, or an extra income that goes to Ahorro. */
export type Kind = Envelope | "income" | "extra";

export type DemoMovement = {
	id: number;
	concept: string;
	cents: number;
	kind: Kind;
	/** 0 is today, 1 yesterday, 2 the day before. */
	daysAgo: number;
	/** Saved on the phone without a connection. */
	pending?: boolean;
	bank?: string;
};

export type DemoGoal = { id: number; name: string; savedCents: number; targetCents: number };

type Bill = { id: number; name: string; cents: number; due: string };

/** Out: Bienvenida and Entrar. Setup: the two Configuración steps. In: the tabs. */
export type Session = "out" | "setup" | "in";

export type Alert = "wants80" | "due" | "cycleEnd" | "weekly";
export type Bank = "bcp" | "yape" | "interbank" | "bbva" | "plin" | "scotiabank";

type Toast = { id: number; text: string; undo?: () => void };

type Money = { envelopes: Record<Envelope, number>; ngStart: number; spent: number };

type Demo = Money & {
	session: Session;
	name: string;
	email: string;
	daysLeft: number;
	cycleDay: number;
	movements: DemoMovement[];
	goals: DemoGoal[];
	bills: Bill[];
	split: { needs: number; wants: number };
	incomeCents: number;
	payday: number;
	plus: boolean;
	biometrics: boolean;
	alerts: Record<Alert, boolean>;
	banks: Record<Bank, boolean>;
	tamboRule: boolean;
	suggestionOff: boolean;
	freshId: number;
	nextId: number;
	/** Set by «Listo» in Tus bancos: Ajustes shows a bank notice a moment later. */
	bankNotice: boolean;
	toast: Toast | null;
};

/** Day groups of Movimientos, as the prototype names them. */
export const DAY_LABELS = ["Hoy", "Ayer", "Miércoles 16"];

function example(session: Session): Demo {
	return {
		session,
		name: "Edzon",
		email: "edzon@correo.pe",
		envelopes: { needs: 101648, wants: 49250, savings: 72000 },
		ngStart: 153098,
		spent: 2200,
		daysLeft: 22,
		cycleDay: 9,
		movements: [
			{ id: 2, concept: "Café", cents: 950, kind: "wants", daysAgo: 0 },
			{ id: 1, concept: "Taxi", cents: 1250, kind: "needs", daysAgo: 0 },
			{ id: 3, concept: "Cine", cents: 3200, kind: "wants", daysAgo: 1 },
			{ id: 4, concept: "Combi", cents: 250, kind: "needs", daysAgo: 1 },
			{ id: 5, concept: "Tambo", cents: 1850, kind: "wants", daysAgo: 1 },
			{ id: 6, concept: "Mercado", cents: 6420, kind: "needs", daysAgo: 2 },
			{ id: 7, concept: "Spotify", cents: 1690, kind: "wants", daysAgo: 2 },
		],
		goals: [
			{ id: 1, name: "Viaje a Cusco", savedCents: 34000, targetCents: 120000 },
			{ id: 2, name: "Laptop", savedCents: 60000, targetCents: 240000 },
			{ id: 3, name: "Curso de inglés", savedCents: 15000, targetCents: 45000 },
		],
		bills: [{ id: 1, name: "Celular", cents: 5000, due: "Vence mañana" }],
		split: { needs: 50, wants: 30 },
		incomeCents: 250000,
		payday: 30,
		plus: true,
		biometrics: true,
		alerts: { wants80: true, due: true, cycleEnd: true, weekly: false },
		banks: { bcp: true, yape: true, interbank: false, bbva: false, plin: false, scotiabank: false },
		tamboRule: false,
		suggestionOff: false,
		freshId: 0,
		nextId: 100,
		bankNotice: false,
		toast: null,
	};
}

let state = example("out");
const listeners = new Set<() => void>();

function update(change: (current: Demo) => Partial<Demo>) {
	state = { ...state, ...change(state) };
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useDemo(): Demo {
	return useSyncExternalStore(subscribe, () => state);
}

/** «Puedes gastar hoy»: what is left for today, negative once today's spending passes it. */
export function spendableToday(demo: Demo): number {
	return Math.round(demo.ngStart / demo.daysLeft) - demo.spent;
}

/** An income split into the envelopes. Ahorro keeps what rounding leaves, so the three add up. */
export function splitCents(cents: number, split: Demo["split"]): Record<Envelope, number> {
	const needs = Math.round((cents * split.needs) / 100);
	const wants = Math.round((cents * split.wants) / 100);
	return { needs, wants, savings: cents - needs - wants };
}

/** What `movement` does to the envelopes, applied once (`sign` 1) or undone (`sign` -1). */
function applied(money: Money, movement: DemoMovement, sign: 1 | -1, split: Demo["split"]): Money {
	const envelopes = { ...money.envelopes };
	let { ngStart, spent } = money;
	if (movement.kind === "income") {
		const { needs, wants, savings } = splitCents(movement.cents, split);
		envelopes.needs += sign * needs;
		envelopes.wants += sign * wants;
		envelopes.savings += sign * savings;
		if (movement.daysAgo === 0) ngStart += sign * (needs + wants);
	} else if (movement.kind === "extra") {
		envelopes.savings += sign * movement.cents;
	} else {
		envelopes[movement.kind] -= sign * movement.cents;
		if (movement.kind !== "savings" && movement.daysAgo === 0) spent += sign * movement.cents;
	}
	return { envelopes, ngStart, spent };
}

function moneyOf(current: Demo): Money {
	return { envelopes: current.envelopes, ngStart: current.ngStart, spent: current.spent };
}

// ---------- session ----------

export function setSession(session: Session) {
	update(() => ({ session }));
}

export function setProfile(name: string, email: string) {
	update(() => ({ name: name.trim() || "Edzon", email: email.trim() || "edzon@correo.pe" }));
}

/** Entrar: the example account in the middle of its cycle. */
export function signIn() {
	const { name, email } = state;
	state = { ...example("in"), name, email };
	update(() => ({}));
}

export function setIncome(incomeCents: number) {
	update(() => ({ incomeCents }));
}

/** «Empezar» after Tu reparto: the first day of the cycle, with nothing noted yet. */
export function startFirstDay() {
	update((current) => {
		const envelopes = splitCents(current.incomeCents, current.split);
		return {
			session: "in",
			cycleDay: 1,
			daysLeft: 30,
			envelopes,
			ngStart: envelopes.needs + envelopes.wants,
			spent: 0,
			movements: [],
			goals: [],
			bills: [],
		};
	});
}

export function signOut(toast?: string) {
	state = example("out");
	update(() => ({}));
	if (toast) showToast(toast);
}

// ---------- movements ----------

let freshTimer: ReturnType<typeof setTimeout> | undefined;

// The mark lasts just the rise. Kept longer, the row rose again each time a filter showed it.
function forgetFresh() {
	clearTimeout(freshTimer);
	freshTimer = setTimeout(() => update(() => ({ freshId: 0 })), 400);
}

/** Notes today's movements and returns their ids, the last one marked as fresh. */
export function addMovements(list: Omit<DemoMovement, "id" | "daysAgo">[]): number[] {
	const ids: number[] = [];
	update((current) => {
		let money = moneyOf(current);
		let nextId = current.nextId;
		const added = list.map((item) => {
			const movement = { ...item, id: ++nextId, daysAgo: 0 };
			money = applied(money, movement, 1, current.split);
			ids.push(movement.id);
			return movement;
		});
		return {
			...money,
			nextId,
			freshId: nextId,
			movements: [...added.reverse(), ...current.movements],
		};
	});
	forgetFresh();
	return ids;
}

export function removeMovements(ids: number[]) {
	update((current) => {
		let money = moneyOf(current);
		for (const movement of current.movements) {
			if (ids.includes(movement.id)) money = applied(money, movement, -1, current.split);
		}
		return { ...money, movements: current.movements.filter((m) => !ids.includes(m.id)) };
	});
}

export function editMovement(id: number, change: Partial<Omit<DemoMovement, "id">>) {
	update((current) => {
		const old = current.movements.find((m) => m.id === id);
		if (!old) return {};
		const edited = { ...old, ...change };
		const money = applied(
			applied(moneyOf(current), old, -1, current.split),
			edited,
			1,
			current.split,
		);
		return { ...money, movements: current.movements.map((m) => (m.id === id ? edited : m)) };
	});
}

/** Deletes a movement with «Deshacer», which puts it back in its place. */
export function deleteMovement(id: number) {
	const index = state.movements.findIndex((m) => m.id === id);
	const movement = state.movements[index];
	if (!movement) return;
	removeMovements([id]);
	showToast(`${movement.concept} eliminado`, () => {
		update((current) => {
			const movements = [...current.movements];
			movements.splice(index, 0, movement);
			return {
				...applied(moneyOf(current), movement, 1, current.split),
				movements,
				freshId: movement.id,
			};
		});
		forgetFresh();
	});
}

export function payBill(id: number) {
	const bill = state.bills.find((b) => b.id === id);
	if (!bill) return;
	const ids = addMovements([{ concept: bill.name, cents: bill.cents, kind: "needs" }]);
	update((current) => ({ bills: current.bills.filter((b) => b.id !== id) }));
	showToast(`${bill.name} pagado`, () => {
		removeMovements(ids);
		update((current) => ({ bills: [...current.bills, bill] }));
	});
}

// ---------- goals ----------

export function addGoal(name: string, targetCents: number) {
	update((current) => ({
		nextId: current.nextId + 1,
		goals: [...current.goals, { id: current.nextId + 1, name, savedCents: 0, targetCents }],
	}));
	showToast(`Meta creada: ${name}`);
}

/** Moves money from Ahorro general into a goal. */
export function fundGoal(id: number, cents: number) {
	update((current) => {
		if (current.envelopes.savings < cents) return {};
		return {
			envelopes: { ...current.envelopes, savings: current.envelopes.savings - cents },
			goals: current.goals.map((g) =>
				g.id === id ? { ...g, savedCents: g.savedCents + cents } : g,
			),
		};
	});
}

/** Deletes a goal; its money goes back to Ahorro general or to what you can spend (Gustos). */
export function deleteGoal(id: number, to: "savings" | "spend") {
	const index = state.goals.findIndex((g) => g.id === id);
	const goal = state.goals[index];
	if (!goal) return;
	const move = (sign: 1 | -1) =>
		update((current) => {
			const envelopes = { ...current.envelopes };
			let { ngStart } = current;
			if (to === "savings") envelopes.savings += sign * goal.savedCents;
			else {
				envelopes.wants += sign * goal.savedCents;
				ngStart += sign * goal.savedCents;
			}
			const goals = current.goals.filter((g) => g.id !== id);
			if (sign === -1) goals.splice(index, 0, goal);
			return { envelopes, ngStart, goals };
		});
	move(1);
	showToast(`${goal.name} eliminada`, () => move(-1));
}

// ---------- settings ----------

export function setDemo(change: Partial<Demo>) {
	update(() => change);
}

// ---------- toast ----------

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** The dark notice at the bottom. It leaves on its own after 4.5 s. */
export function showToast(text: string, undo?: () => void) {
	clearTimeout(toastTimer);
	update((current) => ({
		toast: { id: current.nextId + 1, text, undo },
		nextId: current.nextId + 1,
	}));
	toastTimer = setTimeout(hideToast, 4500);
}

export function hideToast() {
	clearTimeout(toastTimer);
	update(() => ({ toast: null }));
}
