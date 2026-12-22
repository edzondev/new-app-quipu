import { CLAIM_KINDS, DEADLINE_NOTE, OTHER_WAYS_NOTE } from "../../shared/claim";
import { DAY_MS, formatCents, getLimaDate } from "../../shared/format";
import { PROVIDER } from "../../shared/legal";
import type { Doc } from "../_generated/dataModel";
import { emailLayout, escapeHtml, SANS } from "./layout";

type Section = { title: string; rows: { label: string; value: string }[] };

const timeZone = "America/Lima";
const longDate = new Intl.DateTimeFormat("es-PE", { timeZone, dateStyle: "long" });
const shortTime = new Intl.DateTimeFormat("es-PE", { timeZone, timeStyle: "short" });

const TITLE_4 = "4. Observaciones y acciones adoptadas por el proveedor";
const ANSWERED_ON = "Fecha de comunicación de la respuesta";

/** As the official sheet numbers them: 000000001-2026. */
function claimNumber({ number, _creationTime }: Doc<"claims">) {
	const year = getLimaDate(new Date(_creationTime)).slice(0, 4);
	return `${String(number).padStart(9, "0")}-${year}`;
}

/** The sheet, with the order and the titles of the official one. The web shows it and the emails carry it. */
export function claimSheet(claim: Doc<"claims">) {
	const row = (label: string, value = "No indicado") => ({ label, value });
	const { guardian, amountCents } = claim;
	const sections: Section[] = [
		{
			title: "Proveedor",
			rows: [
				row("Nombre", PROVIDER.name),
				row("RUC", PROVIDER.ruc),
				row("Domicilio", PROVIDER.address),
			],
		},
		{
			title: "1. Identificación del consumidor reclamante",
			rows: [
				row("Nombre", claim.name),
				row("DNI / CE", claim.document),
				row("Correo electrónico", claim.email),
				row("Teléfono", claim.phone),
				row("Domicilio", claim.address),
				row("Respuesta", claim.replyBy === "email" ? "Por correo electrónico" : "Por carta"),
				...(guardian
					? [
							row("Padre, madre o representante", guardian.name),
							row("Domicilio del representante", guardian.address),
							row("Teléfono del representante", guardian.phone),
							row("Correo del representante", guardian.email),
						]
					: []),
			],
		},
		{
			title: "2. Identificación del bien contratado",
			rows: [
				row("Servicio", claim.service === "plus" ? "Quipu Plus" : "Quipu Gratis"),
				row(
					"Monto reclamado",
					amountCents === undefined ? undefined : `S/ ${formatCents(amountCents)}`,
				),
			],
		},
		{
			title: "3. Detalle de la reclamación y pedido del consumidor",
			rows: [
				row("Tipo", CLAIM_KINDS[claim.kind].label),
				row("Detalle", claim.detail),
				row("Pedido", claim.request),
			],
		},
		{ title: TITLE_4, rows: [row(ANSWERED_ON, "Pendiente")] },
	];
	const at = claim._creationTime;
	return {
		number: claimNumber(claim),
		date: `${longDate.format(at)}, ${shortTime.format(at)}`,
		sections,
	};
}

const html = (value: string) => escapeHtml(value).replace(/\n/g, "<br />");

const line = (style: string, text: string, tone: "e-ink" | "e-mut" = "e-ink") =>
	`<p class="${tone}" style="margin: 0; font-family: ${SANS}; ${style}">${html(text)}</p>`;

const lead = (text: string) =>
	`<tr>
<td style="padding: 0 0 16px;">${line("font-size: 16px; line-height: 24px; color: #241c15;", text)}</td>
</tr>`;

const box = (inner: string) =>
	`<tr>
<td class="e-box" align="left" style="background-color: #f2f3f5; border-radius: 12px; padding: 20px;">${inner}</td>
</tr>`;

const small = "font-size: 13px; line-height: 20px; color: #6d645d;";
const tiny = "font-size: 12px; line-height: 18px; color: #6d645d;";

const sectionHtml = ({ title, rows }: Section) =>
	[
		line(
			"padding: 24px 0 10px; font-size: 14px; line-height: 21px; font-weight: 700; color: #1d1610;",
			title,
		),
		...rows.map(
			({ label, value }) =>
				line(tiny, label, "e-mut") +
				line("padding: 0 0 12px; font-size: 14px; line-height: 21px; color: #1d1610;", value),
		),
	].join("\n");

const notes = (texts: string[]) => `<tr>
<td style="padding: 24px 0 0;">${texts.map((text) => line(`padding: 0 0 8px; ${tiny}`, text, "e-mut")).join("\n")}</td>
</tr>`;

const sectionText = ({ title, rows }: Section) =>
	[title, ...rows.map(({ label, value }) => `${label}: ${value}`)].join("\n");

const sheetHtml = ({ number, date, sections }: ReturnType<typeof claimSheet>) =>
	box(
		[
			line(small, "Libro de Reclamaciones · Hoja de reclamación", "e-mut"),
			line(
				"font-size: 20px; line-height: 28px; font-weight: 700; color: #1d1610;",
				`N.º ${number}`,
			),
			line(small, date, "e-mut"),
			...sections.map(sectionHtml),
		].join("\n"),
	);

const sheetText = ({ number, date, sections }: ReturnType<typeof claimSheet>) =>
	[`Hoja de reclamación N.º ${number}\n${date}`, ...sections.map(sectionText)].join("\n\n");

/** For the person who claims, as soon as they send it. */
export function claimCopyEmail(claim: Doc<"claims">, to: string) {
	const sheet = claimSheet(claim);
	const by = claim.replyBy === "email" ? "a este correo" : "por carta";
	const subject = `Tu hoja de reclamación N.º ${sheet.number}`;
	const intro = `Recibimos tu ${claim.kind}. Te responderemos ${by} en un plazo no mayor a 15 días hábiles.`;
	return {
		subject,
		html: emailLayout({
			subject,
			preview: html(intro),
			to,
			rows: [lead(intro), sheetHtml(sheet), notes([OTHER_WAYS_NOTE, DEADLINE_NOTE])].join("\n"),
		}),
		text: [intro, sheetText(sheet), OTHER_WAYS_NOTE, DEADLINE_NOTE].join("\n\n"),
	};
}

/** For Quipu: what came in, until when to answer it and how. */
export function claimNoticeEmail(claim: Doc<"claims">) {
	const sheet = claimSheet(claim);
	// 15 working days are never fewer than 19 calendar days: that date is in time with any holiday.
	const deadline = longDate.format(claim._creationTime + 19 * DAY_MS);
	const subject = `${CLAIM_KINDS[claim.kind].label} N.º ${sheet.number}: responde hasta el ${deadline}`;
	const how =
		claim.replyBy === "email"
			? "Tu respuesta le llega por correo."
			: "Pidió la respuesta por carta: guárdala ahí y envíala a su domicilio.";
	const intro = `Responde en el panel de Convex, con la función claims:answer y el número ${claim.number}. ${how}`;
	return {
		subject,
		html: emailLayout({
			subject,
			preview: html(intro),
			to: PROVIDER.email,
			rows: [lead(intro), sheetHtml(sheet)].join("\n"),
		}),
		text: [intro, sheetText(sheet)].join("\n\n"),
	};
}

/** For the person who asked for the answer by email. */
export function claimAnswerEmail(
	claim: Doc<"claims">,
	{ text, sentAt }: NonNullable<Doc<"claims">["answer"]>,
	to: string,
) {
	const subject = `Respuesta a tu ${claim.kind} N.º ${claimNumber(claim)}`;
	const intro = `Esta es nuestra respuesta a tu ${claim.kind} del ${longDate.format(claim._creationTime)}.`;
	const sections: Section[] = [
		{ title: TITLE_4, rows: [{ label: ANSWERED_ON, value: longDate.format(sentAt) }] },
		{
			title: "Lo que nos escribiste",
			rows: [
				{ label: "Detalle", value: claim.detail },
				...(claim.request ? [{ label: "Pedido", value: claim.request }] : []),
			],
		},
	];
	return {
		subject,
		html: emailLayout({
			subject,
			preview: html(intro),
			to,
			rows: [
				lead(intro),
				box(line("font-size: 16px; line-height: 24px; color: #1d1610;", text)),
				`<tr>
<td align="left">${sections.map(sectionHtml).join("\n")}</td>
</tr>`,
				notes([OTHER_WAYS_NOTE]),
			].join("\n"),
		}),
		text: [intro, text, ...sections.map(sectionText), OTHER_WAYS_NOTE].join("\n\n"),
	};
}
