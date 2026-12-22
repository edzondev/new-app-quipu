import { emailLayout, escapeHtml, SANS } from "./layout";

/** How long a sign-in code lasts. Better Auth reads it too (`expiresIn`, in seconds). */
export const OTP_EXPIRES_IN_MINUTES = 5;

const MONO =
	"&quot;IBM Plex Mono&quot;, ui-monospace, &quot;SFMono-Regular&quot;, Menlo, Consolas, &quot;Liberation Mono&quot;, monospace";

export function otpEmail({ otp, email }: { otp: string; email: string }): {
	subject: string;
	html: string;
	text: string;
} {
	const subject = "Tu código de Quipu";
	const lead = "Usa este código para entrar a Quipu.";
	const expiry = `Vence en ${OTP_EXPIRES_IN_MINUTES} minutos.`;
	const gray = "Si no lo pediste, ignora este correo.";

	const safeOtp = escapeHtml(otp);

	const html = emailLayout({
		subject,
		preview: `Tu código es ${safeOtp}.`,
		to: email,
		rows: `<tr>
<td class="e-ink" align="left" style="padding: 0 0 24px; font-family: ${SANS}; font-size: 16px; line-height: 24px; color: #241c15;">${lead} <span style="white-space: nowrap;">${expiry}</span></td>
</tr>
<tr>
<td class="e-box" align="center" style="background-color: #f2f3f5; border-radius: 12px; padding: 20px 16px;">
<p class="e-ink" style="margin: 0; padding-left: 0.32em; font-family: ${MONO}; font-size: 40px; line-height: 1.15; font-weight: 700; letter-spacing: 0.32em; color: #1d1610;">${safeOtp}</p>
</td>
</tr>
<tr>
<td class="e-mut" align="left" style="padding: 24px 0 0; font-family: ${SANS}; font-size: 14px; line-height: 20px; color: #6d645d;">${gray}</td>
</tr>`,
	});

	const text = `${lead} ${expiry}

${otp}

${gray}

Este correo se envió a ${email}.

Quipu`;

	return { subject, html, text };
}
