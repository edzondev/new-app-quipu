import { describe, expect, it } from "vitest";
import { ago, bankLook } from "@/features/detection/detection-rules";

const AT = Date.parse("2026-12-19T15:00:00Z");
const MINUTE = 60_000;

describe("ago", () => {
	it("says how long ago the bank posted it", () => {
		expect(ago(AT, AT + 30_000)).toBe("ahora mismo");
		expect(ago(AT, AT + 2 * MINUTE)).toBe("hace 2 min");
		expect(ago(AT, AT + 59 * MINUTE)).toBe("hace 59 min");
		expect(ago(AT, AT + 3 * 60 * MINUTE)).toBe("hace 3 h");
		expect(ago(AT, AT + 25 * 60 * MINUTE)).toBe("hace 1 día");
		expect(ago(AT, AT + 72 * 60 * MINUTE)).toBe("hace 3 días");
	});

	it("a clock a little behind is still now", () => {
		expect(ago(AT, AT - 5_000)).toBe("ahora mismo");
	});
});

describe("bankLook", () => {
	it("Plin comes inside BBVA, Interbank and Scotiabank", () => {
		expect(bankLook("pe.com.interbank.mobilebanking", "Interbank").sub).toBe(
			"Consumos y Plin que recibes",
		);
		expect(bankLook("com.bbva.nxt_peru", "BBVA").sub).toBe("Consumos y Plin que recibes");
		expect(bankLook("com.bcp.innovacxion.yapeapp", "Yape").sub).toBe("Yapeos que recibes");
		expect(bankLook("com.bcp.bank.bcp", "BCP")).toMatchObject({
			letter: "B",
			sub: "Consumos con tarjeta",
		});
	});

	it("an app outside the catalog still gets a badge", () => {
		expect(bankLook("pe.other.bank", "Otro").letter).toBe("O");
	});
});
