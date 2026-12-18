import * as z from "zod/mini";

export const emailSchema = z
	.string()
	.check(
		z.trim(),
		z.minLength(1, "Escribe tu correo."),
		z.regex(z.regexes.email, "Correo inválido."),
	);

const NAME_MAX = 40;

/** What Quipu calls you. Convex checks the same rule. */
export const nameSchema = z
	.string()
	.check(
		z.trim(),
		z.minLength(1, "Escribe tu nombre."),
		z.maxLength(NAME_MAX, `Máximo ${NAME_MAX} caracteres.`),
	);

export const otpSchema = z.string().check(z.regex(/^\d{6}$/, "El código tiene 6 dígitos."));

export type AuthError = { code?: string; status?: number } | null | undefined;

const messages: Record<string, string> = {
	INVALID_OTP: "Código incorrecto.",
	OTP_EXPIRED: "El código venció.",
	TOO_MANY_ATTEMPTS: "Demasiados intentos. Pide un código nuevo.",
	INVALID_EMAIL: "Correo inválido.",
};

export function getAuthErrorMessage(error: AuthError): string {
	// 429 = our code-send limit (convex/rateLimits.ts) or Better Auth's own limit
	if (error?.status === 429) return "Espera un momento antes de intentarlo otra vez.";
	return (error?.code && messages[error.code]) || "Algo salió mal. Inténtalo otra vez.";
}

/** 90 → "1:30", the resend countdown in the design. */
export function formatCountdown(totalSeconds: number): string {
	return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
}
