import { ConvexError, v } from "convex/values";
import * as z from "zod/mini";
import { CLAIM_MAX } from "../shared/claim";
import { PROVIDER } from "../shared/legal";
import { MAX_AMOUNT_CENTS } from "../shared/messages";
import { env, internalMutation, type MutationCtx, mutation } from "./_generated/server";
import { resend } from "./auth";
import { claimAnswerEmail, claimCopyEmail, claimNoticeEmail, claimSheet } from "./emails/claim";
import { limitClaims } from "./rateLimits";
import { claim as claimFields } from "./schema";

const filled = (max: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(max));

const contact = {
	name: filled(CLAIM_MAX.name),
	address: z.optional(filled(CLAIM_MAX.address)),
	phone: z.optional(filled(CLAIM_MAX.phone)),
	email: z.optional(filled(CLAIM_MAX.email).check(z.regex(z.regexes.email))),
};

const claimSchema = z
	.object({
		...contact,
		document: filled(CLAIM_MAX.document),
		replyBy: z.enum(["email", "letter"]),
		guardian: z.optional(z.object(contact)),
		service: z.enum(["free", "plus"]),
		amountCents: z.optional(z.int().check(z.positive(), z.maximum(MAX_AMOUNT_CENTS))),
		kind: z.enum(["reclamo", "queja"]),
		detail: filled(CLAIM_MAX.detail),
		request: z.optional(filled(CLAIM_MAX.request)),
	})
	// There has to be somewhere to answer.
	.check(z.refine((one) => Boolean(one.replyBy === "email" ? one.email : one.address)));

async function send(
	ctx: MutationCtx,
	to: string,
	mail: { subject: string; html: string; text: string },
) {
	if (env.OTP_DELIVERY === "log") {
		console.log(`Correo a ${to}: ${mail.subject}`);
		return;
	}
	await resend.sendEmail(ctx, {
		from: env.RESEND_FROM,
		to,
		replyTo: [PROVIDER.email],
		...mail,
	});
}

/** Saves a sheet of the Libro de Reclamaciones and returns it, to show and print. */
// oxlint-disable-next-line @convex-dev/require-access-control -- the law asks that anyone can claim, with no account
export const file = mutation({
	args: claimFields,
	returns: v.object({
		number: v.string(),
		date: v.string(),
		sections: v.array(
			v.object({
				title: v.string(),
				rows: v.array(v.object({ label: v.string(), value: v.string() })),
			}),
		),
	}),
	handler: async (ctx, args) => {
		const result = claimSchema.safeParse(args);
		if (!result.success) throw new ConvexError("Revisa los datos e inténtalo otra vez.");
		await limitClaims(ctx);
		const last = await ctx.db.query("claims").withIndex("by_number").order("desc").first();
		const id = await ctx.db.insert("claims", { ...result.data, number: (last?.number ?? 0) + 1 });
		const claim = await ctx.db.get("claims", id);
		if (!claim) throw new Error("La hoja no se guardó");
		if (claim.email) await send(ctx, claim.email, claimCopyEmail(claim, claim.email));
		await send(ctx, PROVIDER.email, claimNoticeEmail(claim));
		return claimSheet(claim);
	},
});

/**
 * Quipu's answer, written in the Convex dashboard. It stays in the sheet with its date, as the law
 * asks, so it is given once.
 */
export const answer = internalMutation({
	args: { number: v.number(), text: v.string() },
	returns: v.string(),
	handler: async (ctx, { number, text }) => {
		const claim = await ctx.db
			.query("claims")
			.withIndex("by_number", (q) => q.eq("number", number))
			.unique();
		if (!claim) throw new Error(`No hay una hoja con el número ${number}`);
		if (claim.answer) throw new Error(`La hoja ${number} ya tiene respuesta`);
		if (!text.trim()) throw new Error("Escribe la respuesta");
		const given = { text: text.trim(), sentAt: Date.now() };
		await ctx.db.patch("claims", claim._id, { answer: given });
		if (claim.replyBy === "letter" || !claim.email) {
			return `Guardada. Envía la carta a: ${claim.address}`;
		}
		await send(ctx, claim.email, claimAnswerEmail(claim, given, claim.email));
		return `Guardada y enviada a ${claim.email}`;
	},
});
