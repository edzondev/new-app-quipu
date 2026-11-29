import type { PlusStatus } from "@quipu/backend/shared/billing";
import { expect, test } from "vitest";
import { canBuy, storePrice } from "@/features/plus/plus";

const PLAY = { source: "play", sku: "quipu_plus" } as const;

const cases: [PlusStatus, boolean][] = [
	[{ kind: "free" }, true],
	[{ kind: "lapsed", payerIsMe: true }, true],
	[{ kind: "lapsed", payerIsMe: false }, true],
	[{ kind: "paid", ...PLAY, interval: "year", amountCents: 8_990, renewsAt: null }, false],
	[{ kind: "ending", source: "polar", sku: null, interval: "month", endsAt: null }, false],
	[{ kind: "pastDue", ...PLAY, interval: null }, false],
	[{ kind: "household", payerName: "Ana" }, false],
];

test.each(cases)("%j can buy Plus: %s", (status, expected) => {
	expect(canBuy(status)).toBe(expected);
});

test("a store price in soles keeps its label and gives its céntimos", () => {
	expect(storePrice({ price: 89.9, priceString: "S/ 89.90", currencyCode: "PEN" })).toEqual({
		label: "S/ 89.90",
		cents: 8_990,
	});
	expect(storePrice({ price: 0.01, priceString: "S/ 0.01", currencyCode: "PEN" })?.cents).toBe(1);
	expect(
		storePrice({ price: 1234.56, priceString: "S/ 1,234.56", currencyCode: "PEN" })?.cents,
	).toBe(123_456);
});

test("a store price in another currency is shown as the store writes it, with no céntimos", () => {
	expect(storePrice({ price: 24.99, priceString: "US$24.99", currencyCode: "USD" })).toEqual({
		label: "US$24.99",
		cents: null,
	});
	expect(storePrice(null)).toBeNull();
	expect(storePrice(undefined)).toBeNull();
});
