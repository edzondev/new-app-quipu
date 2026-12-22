import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { claimAnswerEmail, claimCopyEmail, claimNoticeEmail } from "../convex/emails/claim";
import { type Harness, harness } from "./harness";

// 9:14 in Lima.
const NOW = "2026-12-22T14:14:00.000Z";
const log = vi.spyOn(console, "log");
beforeEach(() => {
	vi.useFakeTimers({ now: new Date(NOW) });
	log.mockReset();
});
afterEach(() => {
	vi.useRealTimers();
});

const base = {
	name: "Ana Torres Rojas",
	document: "45678912",
	replyBy: "email" as const,
	email: "ana@correo.pe",
	service: "plus" as const,
	amountCents: 1290,
	kind: "reclamo" as const,
	detail: "Pagué Quipu Plus y la app me sigue mostrando el plan gratis.",
};
const letter = { ...base, replyBy: "letter" as const, email: undefined, address: "Jr. Lima 123" };

const saved = (t: Harness) => t.run((ctx) => ctx.db.query("claims").take(5));
const sheetOf = async (t: Harness) => {
	const [claim] = await saved(t);
	if (!claim) throw new Error("No sheet");
	return claim;
};
const mails = () => log.mock.calls.map(([line]) => String(line));

test("anyone without an account sends a sheet, sees it whole and gets a copy", async () => {
	const t = harness();
	const sheet = await t.mutation(api.claims.file, base);
	expect(sheet.number).toBe("000000001-2026");
	expect(sheet.date.replace(/\s/g, " ")).toBe("22 de diciembre de 2026, 9:14 a. m.");
	const values = new Map(sheet.sections.flatMap(({ rows }) => rows).map((r) => [r.label, r.value]));
	expect(values.get("DNI / CE")).toBe("45678912");
	expect(values.get("Servicio")).toBe("Quipu Plus");
	expect(values.get("Monto reclamado")).toBe("S/ 12.90");
	expect(values.get("Teléfono")).toBe("No indicado");
	expect(values.get("Fecha de comunicación de la respuesta")).toBe("Pendiente");
	expect(mails()).toEqual([
		"Correo a ana@correo.pe: Tu hoja de reclamación N.º 000000001-2026",
		"Correo a soportequipu@gmail.com: Reclamo N.º 000000001-2026: responde hasta el 10 de enero de 2027",
	]);
});

test("the sheets are numbered in a row, also when two arrive at once", async () => {
	const t = harness();
	const sheets = await Promise.all([1, 2, 3].map(() => t.mutation(api.claims.file, base)));
	expect(sheets.map(({ number }) => number).sort()).toEqual([
		"000000001-2026",
		"000000002-2026",
		"000000003-2026",
	]);
});

test("who asks for a letter needs no email, and only Quipu is written to", async () => {
	const t = harness();
	await t.mutation(api.claims.file, letter);
	expect(mails()).toHaveLength(1);
	expect(await t.mutation(internal.claims.answer, { number: 1, text: "Listo." })).toBe(
		"Guardada. Envía la carta a: Jr. Lima 123",
	);
	expect(mails()).toHaveLength(1);
});

test("under 18, the sheet carries their father, mother or representative", async () => {
	const t = harness();
	const sheet = await t.mutation(api.claims.file, {
		...base,
		guardian: { name: "Rosa Rojas", phone: "987 654 321" },
	});
	const rows = sheet.sections.flatMap((section) => section.rows);
	expect(rows).toContainEqual({ label: "Padre, madre o representante", value: "Rosa Rojas" });
	expect(rows).toContainEqual({ label: "Teléfono del representante", value: "987 654 321" });
});

test("without what the law asks for, nothing is saved or sent", async () => {
	const t = harness();
	const wrong = [
		{ ...base, name: "  " },
		{ ...base, document: "" },
		{ ...base, detail: " " },
		{ ...base, email: undefined },
		{ ...base, email: "ana@" },
		{ ...letter, address: undefined },
		{ ...base, amountCents: -1 },
		{ ...base, detail: "x".repeat(3001) },
	];
	for (const claim of wrong) {
		await expect(t.mutation(api.claims.file, claim)).rejects.toThrow("Revisa los datos");
	}
	expect(await saved(t)).toEqual([]);
	expect(mails()).toEqual([]);
});

test("the answer is sent, stays in the sheet with its date and is given once", async () => {
	const t = harness();
	await t.mutation(api.claims.file, base);
	log.mockReset();
	vi.advanceTimersByTime(60_000);
	const answer = () => t.mutation(internal.claims.answer, { number: 1, text: " Ya está activo. " });
	expect(await answer()).toBe("Guardada y enviada a ana@correo.pe");
	expect(mails()).toEqual(["Correo a ana@correo.pe: Respuesta a tu reclamo N.º 000000001-2026"]);
	expect((await sheetOf(t)).answer).toEqual({
		text: "Ya está activo.",
		sentAt: Date.parse(NOW) + 60_000,
	});
	await expect(answer()).rejects.toThrow("ya tiene respuesta");
	await expect(t.mutation(internal.claims.answer, { number: 2, text: "Otra." })).rejects.toThrow(
		"No hay una hoja con el número 2",
	);
	expect(mails()).toHaveLength(1);
});

test("past 20 sheets in an hour it says where else to write, and takes more later", async () => {
	const t = harness();
	const send = () => t.mutation(api.claims.file, base);
	for (let i = 0; i < 20; i++) await send();
	await expect(send()).rejects.toThrow("escríbenos a soportequipu@gmail.com");
	vi.advanceTimersByTime(60 * 60_000);
	expect((await send()).number).toBe("000000021-2026");
});

test("the emails carry the sheet in html and text, with what was typed escaped", async () => {
	const t = harness();
	await t.mutation(api.claims.file, {
		...base,
		kind: "queja",
		detail: "Uno <b>dos</b>\ntres",
		request: "Que respondan.",
	});
	const claim = await sheetOf(t);
	const answer = { text: "Ya & listo", sentAt: Date.parse("2026-12-23T15:00:00Z") };
	const copy = claimCopyEmail(claim, "ana@correo.pe");
	const notice = claimNoticeEmail(claim);
	const reply = claimAnswerEmail(claim, answer, "ana@correo.pe");
	for (const { html, text } of [copy, notice, reply]) {
		expect(html).toContain("Uno &lt;b&gt;dos&lt;/b&gt;<br />tres");
		expect(html).not.toContain("<b>dos");
		expect(text).toContain("Uno <b>dos</b>\ntres");
	}
	expect(copy.text).toContain("Recibimos tu queja. Te responderemos a este correo");
	expect(notice.subject).toMatch(/^Queja N\.º 000000001-2026/);
	expect(reply.text).toContain("Fecha de comunicación de la respuesta: 23 de diciembre de 2026");
	expect(reply.html).toContain("Ya &amp; listo");
});
