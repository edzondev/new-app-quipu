/** Both as the official sheet defines them (Anexo I, DS 101-2022-PCM). */
export const CLAIM_KINDS = {
	reclamo: {
		label: "Reclamo",
		meaning: "Disconformidad relacionada a los productos o servicios.",
	},
	queja: {
		label: "Queja",
		meaning:
			"Disconformidad no relacionada a los productos o servicios; o, malestar o descontento respecto a la atención al público.",
	},
};

/** What the official sheet says at its foot. */
export const OTHER_WAYS_NOTE =
	"La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.";
export const DEADLINE_NOTE =
	"El proveedor debe dar respuesta al reclamo o queja en un plazo no mayor a quince (15) días hábiles, el cual es improrrogable.";

/** The most each text can be. The server rejects what passes it; the web does not let it be typed. */
export const CLAIM_MAX = {
	name: 120,
	document: 20,
	phone: 30,
	email: 254,
	address: 200,
	detail: 3000,
	request: 1000,
};
