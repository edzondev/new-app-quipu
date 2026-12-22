import type { api } from "@quipu/backend/convex/_generated/api";
import { MAX_AMOUNT_CENTS, OVER_MAX_AMOUNT } from "@quipu/backend/shared/messages";
import type { FunctionArgs } from "convex/server";
import * as z from "zod/mini";
import { hasTooManyDecimals, TOO_MANY_DECIMALS, toCents } from "#/lib/budget";

const isBlank = (text: string) => text.trim() === "";

const required = (message: string) => z.string().check(z.refine((text) => !isBlank(text), message));

const optionalEmail = z
	.string()
	.check(
		z.refine((text) => isBlank(text) || z.regexes.email.test(text.trim()), "Correo inválido."),
	);

const optionalAmount = z.string().check(
	z.refine((text) => !hasTooManyDecimals(text), { error: TOO_MANY_DECIMALS, abort: true }),
	z.refine((text) => isBlank(text) || toCents(text) > 0, "Escribe un monto."),
	z.refine((text) => toCents(text) <= MAX_AMOUNT_CENTS, OVER_MAX_AMOUNT),
);

/** The sheet as it is filled in, in the order of the screen. */
export const claimSchema = z
	.object({
		name: required("Escribe tu nombre completo."),
		document: required("Escribe tu DNI o CE."),
		phone: z.string(),
		replyBy: z.enum(["email", "letter"]),
		email: optionalEmail,
		address: z.string(),
		isMinor: z.boolean(),
		guardianName: z.string(),
		guardianAddress: z.string(),
		guardianPhone: z.string(),
		guardianEmail: optionalEmail,
		service: z.enum(["free", "plus"]),
		amount: optionalAmount,
		kind: z.enum(["reclamo", "queja"]),
		detail: required("Escribe el detalle."),
		request: z.string(),
	})
	.check(
		z.refine((claim) => claim.replyBy !== "email" || !isBlank(claim.email), {
			path: ["email"],
			error: "Escribe tu correo electrónico.",
		}),
		z.refine((claim) => claim.replyBy !== "letter" || !isBlank(claim.address), {
			path: ["address"],
			error: "Escribe tu domicilio.",
		}),
		z.refine((claim) => !claim.isMinor || !isBlank(claim.guardianName), {
			path: ["guardianName"],
			error: "Escribe el nombre de tu padre, madre o representante.",
		}),
	);

export type ClaimValues = z.infer<typeof claimSchema>;

/** What the server takes: a field left blank is not sent. */
export function toClaim(values: ClaimValues): FunctionArgs<typeof api.claims.file> {
	const given = (text: string) => text.trim() || undefined;
	return {
		name: values.name,
		document: values.document,
		phone: given(values.phone),
		replyBy: values.replyBy,
		email: given(values.email),
		address: given(values.address),
		guardian: values.isMinor
			? {
					name: values.guardianName,
					address: given(values.guardianAddress),
					phone: given(values.guardianPhone),
					email: given(values.guardianEmail),
				}
			: undefined,
		service: values.service,
		amountCents: toCents(values.amount) || undefined,
		kind: values.kind,
		detail: values.detail,
		request: given(values.request),
	};
}
