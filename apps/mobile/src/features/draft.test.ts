import { expect, it } from "vitest";
import { draftFrom, expenseArgs } from "./draft";

it("prepara la misma revisión desde voz y teclado y guarda las correcciones", () => {
	const draft = draftFrom("treinta y cinco soles en almuerzo con amigos");
	expect(draft).toEqual(draftFrom("35 almuerzo con amigos gustos"));
	if ("error" in draft) throw Error(draft.error);
	expect(draft).toEqual({ raw: "35.00", concept: "Almuerzo con amigos", envelope: "wants" });
	expect(expenseArgs({ ...draft, raw: "25,50", concept: " Almuerzo ", envelope: "needs" })).toEqual(
		{
			space: "personal",
			amountCents: 2550,
			envelope: "needs",
			note: "Almuerzo",
		},
	);
});
it("un concepto sin monto se revisa pero no se guarda hasta corregirlo", () => {
	const draft = draftFrom("almuerzo");
	if ("error" in draft) throw Error(draft.error);
	expect(draft.raw).toBe("");
	expect(expenseArgs(draft)).toHaveProperty("error");
	expect(expenseArgs({ ...draft, raw: "12" })).toMatchObject({ amountCents: 1200 });
});
it("no permite registrar un gasto en Ahorro ni guardar cero", () => {
	expect(expenseArgs({ raw: "35", concept: "Taxi", envelope: "savings" })).toHaveProperty("error");
	expect(expenseArgs({ raw: "0", concept: "", envelope: "wants" })).toHaveProperty("error");
});
