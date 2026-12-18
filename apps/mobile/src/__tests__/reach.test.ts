import { expect, test } from "vitest";
import { reach } from "@/features/home/reach";

const half = { day: 10, daysLeft: 21 };

test.each([
	["nothing left", 0, 5_000, "Sin saldo"],
	["overspent", -100, 5_000, "Sin saldo"],
	["nothing spent yet", 10_000, 0, "Alcanza todo el ciclo"],
	// S/ 100 in 10 days: S/ 10 a day.
	["8 days and a half", 8_500, 10_000, "Alcanza 8 días"],
	["one day", 1_999, 10_000, "Alcanza 1 día"],
	["less than a day", 999, 10_000, "Alcanza 0 días"],
	["one cent short of the whole cycle", 20_999, 10_000, "Alcanza 20 días"],
	["exactly the whole cycle", 21_000, 10_000, "Alcanza todo el ciclo"],
])("%s", (_, balance, spent, text) => {
	expect(reach(balance, spent, half)).toBe(text);
});
