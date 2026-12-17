import { describe, expect, it } from "vitest";
import {
	emailSchema,
	formatCountdown,
	getAuthErrorMessage,
	otpSchema,
} from "../features/auth/sign-in-rules";

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
	return result.error?.issues[0]?.message;
}

describe("emailSchema", () => {
	it("trims a valid email", () => {
		expect(emailSchema.parse("  ana@correo.pe ")).toBe("ana@correo.pe");
	});

	it("asks for an email when empty", () => {
		expect(firstMessage(emailSchema.safeParse("   "))).toBe("Escribe tu correo.");
	});

	it.each(["ana", "ana@", "ana@correo", "ana correo@x.pe"])("rejects %j", (raw) => {
		expect(firstMessage(emailSchema.safeParse(raw))).toBe("Correo inválido.");
	});
});

describe("otpSchema", () => {
	it("accepts 6 digits", () => {
		expect(otpSchema.safeParse("048213").success).toBe(true);
	});

	it.each(["", "12345", "1234567", "12a456", "12 456"])("rejects %j", (raw) => {
		expect(firstMessage(otpSchema.safeParse(raw))).toBe("El código tiene 6 dígitos.");
	});
});

describe("getAuthErrorMessage", () => {
	it.each([
		["INVALID_OTP", "Código incorrecto."],
		["OTP_EXPIRED", "El código venció."],
		["TOO_MANY_ATTEMPTS", "Demasiados intentos. Pide un código nuevo."],
		["INVALID_EMAIL", "Correo inválido."],
	])("maps %s", (code, message) => {
		expect(getAuthErrorMessage({ code, status: 400 })).toBe(message);
	});

	it("maps any 429 to the wait message", () => {
		expect(getAuthErrorMessage({ status: 429 })).toBe(
			"Espera un momento antes de intentarlo otra vez.",
		);
		expect(getAuthErrorMessage({ code: "INVALID_OTP", status: 429 })).toBe(
			"Espera un momento antes de intentarlo otra vez.",
		);
	});

	it.each([{ code: "SOMETHING_NEW" }, {}, null, undefined])("falls back for %j", (error) => {
		expect(getAuthErrorMessage(error)).toBe("Algo salió mal. Inténtalo otra vez.");
	});
});

describe("formatCountdown", () => {
	it.each([
		[90, "1:30"],
		[60, "1:00"],
		[42, "0:42"],
		[5, "0:05"],
		[0, "0:00"],
	])("formats %i as %s", (seconds, text) => {
		expect(formatCountdown(seconds)).toBe(text);
	});
});
