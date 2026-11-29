import { describe, expect, test } from "vitest";
import {
	inviteMessage,
	inviteUrl,
	isInviteExpired,
	joinReasonText,
	limaDay,
} from "@/features/household/invite";

describe("inviteUrl", () => {
	test("points to the web invite page with the code", () => {
		expect(inviteUrl("K7P4QM")).toBe("https://quipu-finance.app/unirme/K7P4QM");
	});
});

describe("inviteMessage", () => {
	test("says who invites by first name, then the link and the code", () => {
		expect(inviteMessage("Edzon Pérez", "K7P4QM")).toBe(
			"Edzon te invitó a llevar juntos los gastos de la casa en Quipu\nhttps://quipu-finance.app/unirme/K7P4QM\nCódigo: K7P4QM",
		);
	});

	test("ignores spaces around the name", () => {
		expect(inviteMessage("  Ana  ", "ABC123").startsWith("Ana te invitó")).toBe(true);
	});
});

describe("isInviteExpired", () => {
	const expiresAt = Date.UTC(2026, 10, 5, 15);

	test("works until one millisecond before it ends", () => {
		expect(isInviteExpired(expiresAt, expiresAt - 1)).toBe(false);
	});

	test("has expired at the exact moment it ends", () => {
		expect(isInviteExpired(expiresAt, expiresAt)).toBe(true);
	});

	test("a used invite (expiresAt 0) never works", () => {
		expect(isInviteExpired(0, expiresAt)).toBe(true);
	});
});

describe("limaDay", () => {
	test("is the day in Lima, not in UTC", () => {
		// 5 nov 03:00 UTC is still 4 nov at 22:00 in Lima.
		expect(limaDay(Date.UTC(2026, 10, 5, 3))).toBe("4 nov");
		expect(limaDay(Date.UTC(2026, 10, 5, 5))).toBe("5 nov");
	});
});

describe("joinReasonText", () => {
	test("rate_limited asks to wait", () => {
		expect(joinReasonText("rate_limited", "Ana")).toBe(
			"Muchos intentos. Prueba de nuevo en unos minutos.",
		);
	});

	test("invalid asks to check the code", () => {
		expect(joinReasonText("invalid", "Ana")).toBe(
			"Ese código no existe. Revísalo o pide uno nuevo.",
		);
	});

	test("expired and full ask the inviter for another one", () => {
		const text = "Esta invitación ya no sirve. Pídele a Ana que te envíe otra.";
		expect(joinReasonText("expired", "Ana")).toBe(text);
		expect(joinReasonText("full", "Ana")).toBe(text);
	});
});
