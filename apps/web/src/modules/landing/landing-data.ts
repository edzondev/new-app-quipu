/**
 * Every text and sample number of the landing. Amounts are in cents and are formatted only
 * when painted. The sample month is Miguel's: S/ 2,800.00 of salary split 50 · 30 · 20.
 */

export type EnvelopeKey = "needs" | "wants" | "savings";

export const NAV_LINKS = [
	{ href: "#como-funciona", label: "Cómo funciona" },
	{ href: "#parejas", label: "Para parejas" },
	{ href: "#precios", label: "Precios" },
	{ href: "#preguntas", label: "Preguntas" },
] as const;

export const NAV = {
	label: "Navegación principal",
	mobileLabel: "Navegación móvil",
	menu: "Menú",
	menuLabel: "Menú de navegación",
	home: "Quipu, inicio",
	signIn: "Entrar",
	signUp: "Empezar gratis",
	skip: "Saltar al contenido",
} as const;

export const HERO = {
	eyebrow: "Tu dinero, con las cosas claras",
	title: "Sabe cuánto puedes gastar",
	titleAccent: "hoy.",
	subtitle: "Tu sueldo, repartido y claro hasta el próximo pago.",
	checks: ["En soles", "Sin conectar tu banco", "Lo básico, gratis"],
	primary: "Empezar gratis",
	secondary: "Ver precios",
	note: "Sin tarjeta. Sin hojas de cálculo. A tu ritmo.",
} as const;

export type SampleEnvelope = {
	key: EnvelopeKey;
	name: string;
	cents: number;
	assignedCents: number;
};

export const ENVELOPES: readonly SampleEnvelope[] = [
	{ key: "needs", name: "Necesidades", cents: 53_060, assignedCents: 140_000 },
	{ key: "wants", name: "Gustos", cents: 29_250, assignedCents: 84_000 },
	{ key: "savings", name: "Ahorro", cents: 26_600, assignedCents: 56_000 },
];

export type SampleRow = {
	name: string;
	detail: string;
	/** Expenses are negative, income positive; commitments are what is due. */
	cents: number;
	envelope: EnvelopeKey;
	/** Due soon: the dot goes amber. */
	soon?: boolean;
	action?: string;
};

export const INCOME: SampleRow = {
	name: "Sueldo",
	detail: "Ingreso · ayer",
	cents: 280_000,
	envelope: "savings",
};

export const EXPENSE: SampleRow = {
	name: "Mercado",
	detail: "Necesidades · hoy",
	cents: -2_500,
	envelope: "needs",
};

export const CELULAR: SampleRow = {
	name: "Celular",
	detail: "Vence en 3 días · Necesidades",
	cents: 5_000,
	envelope: "needs",
	soon: true,
	action: "Ya pagué",
};

export const GOAL = { name: "Laptop", savedCents: 105_000, targetCents: 350_000 } as const;

/** The sample Inicio: the same screen in the hero, the camera and «Por qué Quipu». */
export const HOME = {
	address: "quipu · /inicio",
	tabs: ["Inicio", "Movimientos", "Progreso", "Ahorros", "Compromisos"],
	spaces: ["Personal", "Nuestro espacio"],
	register: "+ Registrar",
	avatar: "M",
	greeting: "Hola, Miguel",
	cycle: "Ciclo 15 oct → 14 nov · quedan 16 días",
	todayLabel: "Puedes gastar hoy",
	todayCents: 6_859,
	todayNote: "Sin tocar tus compromisos ni tu ahorro.",
	envelopesLabel: "Tus sobres",
	commitmentsLabel: "Próximos compromisos",
	commitments: [
		CELULAR,
		{ name: "Internet", detail: "Vence el 6 nov · Necesidades", cents: 8_900, envelope: "needs" },
		{ name: "Streaming", detail: "Vence el 9 nov · Gustos", cents: 3_500, envelope: "wants" },
	] satisfies SampleRow[],
	movementsLabel: "Movimientos recientes",
	movements: [
		{ name: "Bodega", detail: "Gustos · hoy", cents: -2_000, envelope: "wants" },
		EXPENSE,
		INCOME,
	] satisfies SampleRow[],
	goalsLabel: "Tus metas",
	label:
		"Ejemplo del Inicio de Quipu. Hola, Miguel. Puedes gastar hoy 68 soles con 59 céntimos, sin tocar tus compromisos ni tu ahorro. Sobres: Necesidades 530 soles con 60, Gustos 292 soles con 50 y Ahorro 266 soles. Próximo compromiso: Celular, vence en 3 días.",
} as const;

export const CAMERA = {
	buildLabel:
		"Ejemplo de cómo se arma el número del día. Entra el sueldo, 2,800 soles. Se reparte en Necesidades, Gustos y Ahorro. Se reserva el Celular, 50 soles, que vence en 3 días. Puedes gastar hoy 68 soles con 59 céntimos.",
	boardLabel:
		"Ejemplo de Quipu en el día a día: un gasto de 25 soles en el mercado, tus sobres, el Celular que vence en 3 días y la meta Laptop, con 1,050 de 3,500 soles.",
} as const;

export const STEPS_SECTION = {
	index: "01 /",
	eyebrow: "Un hábito sencillo",
	title: ["Así funciona,", "en tres pasos."],
	aside: ["No necesitas saber de finanzas.", "Solo empezar por lo que tienes hoy."],
} as const;

export const STEPS = [
	{
		number: "01",
		title: "Anotas",
		text: "El sueldo, el mercado, ese cafecito. Registra lo que entra y lo que sale.",
		label: "Ejemplo de registro: un gasto de 25 soles en el mercado, del sobre Necesidades.",
	},
	{
		number: "02",
		title: "Quipu reparte",
		text: "Tu dinero tiene un lugar: Necesidades, Gustos y Ahorro. Tú eliges el reparto.",
		label:
			"Ejemplo del reparto del sueldo: 50 % a Necesidades, 1,400 soles; 30 % a Gustos, 840 soles; y 20 % a Ahorro, 560 soles.",
	},
	{
		number: "03",
		title: "Sabes tu número",
		text: "Mira cuánto puedes gastar hoy. Tus pagos pendientes y tu ahorro ya están separados.",
		label: "Ejemplo del número del día: puedes gastar 68 soles con 59. Celular vence en tres días.",
	},
] as const;

export const REGISTER = {
	tabs: ["Gasto", "Ingreso"],
	amountLabel: "¿Cuánto fue?",
	when: "Hoy",
	save: "Guardar",
	splitLabel: "Cada sol, en su lugar",
} as const;

/** Share of the salary of each envelope in the sample split. */
export const SPLIT: Record<EnvelopeKey, number> = { needs: 50, wants: 30, savings: 20 };

export const WHY_SECTION = {
	index: "02 /",
	eyebrow: "Menos cuentas en la cabeza",
	title: "Por qué Quipu.",
	text: "Excel sirve. Quipu te deja el número listo para el día a día.",
	pillsLabel: "Qué hace Quipu por ti",
	caption: "Comparación entre Quipu, Excel y no llevar un registro de tus finanzas",
	corner: "En el día a día",
	note: "Excel: versión web gratuita, sin fórmulas ni automatizaciones propias. Los avisos de Quipu se ven dentro de la app.",
} as const;

export const COMPARISON_COLUMNS = ["Quipu", "Excel", "No llevar nada"] as const;

/** The part of the sample Inicio that each reason lights up. */
export type HomePart = "today" | "commitments" | "soon" | "spaces";

export const COMPARISON_ROWS = [
	{
		criterion: "Te dice cuánto puedes gastar hoy",
		values: ["Sí", "Haciendo cuentas", "No"],
		part: "today",
	},
	{
		criterion: "Reserva tus pagos del mes antes de gastar",
		values: ["Sí", "A mano", "No"],
		part: "commitments",
	},
	{
		criterion: "Te avisa antes de que venza un pago",
		values: ["Sí", "No", "No"],
		part: "soon",
	},
	{
		criterion: "Para parejas, cada uno con lo suyo",
		values: ["Sí, con Quipu Plus", "Complicado", "No"],
		part: "spaces",
	},
	{ criterion: "Precio", values: ["Gratis lo básico", "Gratis", "Gratis"] },
] as const satisfies readonly { criterion: string; values: readonly string[]; part?: HomePart }[];

export const COUPLES = {
	index: "03 /",
	eyebrow: "Nuestro espacio",
	title: ["Lo tuyo. Lo mío.", "Lo nuestro."],
	paragraphs: [
		"Cada uno lleva lo suyo y los dos ven el mismo mes. Un espacio para los gastos de casa, sin mezclarlo todo.",
		"Tus sobres personales son privados. Aquí solo se ve lo que aportan y lo que gastan juntos.",
	],
	plusPill: "Parte de Quipu Plus · para dos",
	plusButton: "Conocer Quipu Plus",
	space: "Nuestro espacio",
	line: "Con Ana · quedan 16 días",
	todayLabel: "Pueden gastar hoy juntos",
	todayCents: 4_233,
	cursors: { me: "Tú", partner: "Ana" },
	avatars: { me: "E", partner: "A" },
	rows: [
		{ name: "Mercado", detail: "Necesidades · Anotó Ana", cents: -4_500, envelope: "needs" },
		{ name: "Cine", detail: "Gustos · Anotaste tú", cents: -3_000, envelope: "wants" },
	] satisfies SampleRow[],
	note: ["Lo personal se queda contigo.", "Aquí, solo lo que comparten."],
	label:
		"Ejemplo de Nuestro espacio, con Ana. Pueden gastar hoy juntos 42 soles con 33. Ana anota Mercado, 45 soles, y tú anotas Cine, 30 soles. Tus sobres personales siguen siendo privados.",
} as const;

export const PRICING = {
	index: "04 /",
	eyebrow: "A tu medida",
	title: ["Empieza gratis.", "Crece si lo necesitas."],
	subtitle: "Lo básico para ordenar tu mes no te cuesta nada.",
	billingLabel: "Periodo de pago",
} as const;

export type Billing = "annual" | "monthly";

export const BILLING: readonly { value: Billing; label: string }[] = [
	{ value: "annual", label: "Anual" },
	{ value: "monthly", label: "Mensual" },
];

export const FREE_PLAN = {
	name: "Gratis",
	sub: "Para empezar con las cosas claras.",
	price: "S/ 0",
	priceNote: "sin límite de tiempo",
	line: "Lo esencial, todos los días.",
	features: [
		"Registra ingresos y gastos",
		"Sobres y tu número del día",
		"Compromisos y sus vencimientos",
		"2 metas de ahorro",
		"Tu fondo de emergencia",
	],
	cta: "Empezar gratis",
	foot: "Sin tarjeta.",
} as const;

export const PLUS_PLAN = {
	name: "Quipu Plus",
	sub: "Más espacio para tus planes y los de ambos.",
	badge: "EL PLAN ANUAL TE SALE MEJOR",
	prices: {
		annual: { cents: 8_990, note: "al año" },
		monthly: { cents: 1_290, note: "al mes" },
	},
	features: [
		"Todo lo de Gratis",
		"Nuestro espacio, para los dos",
		"Más de 2 metas de ahorro",
		"Progreso completo con PDF y Excel",
	],
	cta: "Ver Quipu Plus",
} as const;

export const FAQ_SECTION = {
	index: "05 /",
	eyebrow: "Sin vueltas",
	title: ["Por si te", "lo preguntabas."],
} as const;

export const FAQ = [
	{
		question: "¿Tengo que conectar mi banco?",
		answer:
			"No. Tú anotas tus ingresos y gastos. Quipu no necesita entrar a tu cuenta bancaria para ayudarte a ordenar tu mes.",
	},
	{
		question: "¿Está en soles?",
		answer:
			"Sí. Tus movimientos, sobres, compromisos y metas se llevan en soles (S/). Pensado para tu día a día en Perú.",
	},
	{
		question: "¿Qué pasa si se acaba mi Plus?",
		answer:
			"Tus datos se quedan. Lo que es parte de Plus pasa a solo lectura; puedes seguir usando las funciones del plan Gratis.",
	},
	{
		question: "¿Funciona en el celular?",
		answer:
			"Sí, puedes usar la web desde el navegador de tu celular. La app para el celular viene pronto.",
	},
	{
		question: "¿Necesito saber de finanzas?",
		answer:
			"No. Empieza con lo que tienes hoy y anota tus movimientos. Quipu separa tu dinero en sobres y te muestra cuánto puedes gastar cada día.",
	},
] as const;

export const FINAL = {
	title: ["Empieza tu mes con", "un número claro."],
	text: "No se trata de dejar de gastar. Se trata de saber con cuánto cuentas.",
	cta: "Empezar gratis",
} as const;

export const FOOTER = {
	tagline: "Tu dinero, con las cosas claras.",
	top: "Quipu, volver arriba",
	linksLabel: "Información legal",
	/** Libro de Reclamaciones has no page yet: it stays as text. */
	links: [
		{ label: "Términos", href: "https://quipu-finance.app/terminos" },
		{ label: "Privacidad", href: "https://quipu-finance.app/privacidad" },
		{ label: "Libro de Reclamaciones" },
		{ label: "Contacto", href: "mailto:soportequipu@gmail.com" },
	],
	copyright: "© 2026 Quipu",
	made: "Hecho en Lima, para tu día a día.",
} as const;
