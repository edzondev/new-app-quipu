export type Device = { id: string; name: string; detail: string };

export const SAMPLE_PASSKEYS: Device[] = [
	{ id: "passkey_phone", name: "Este celular", detail: "Pixel 8 · activada el 24 oct" },
	{ id: "passkey_chrome", name: "Chrome · Windows", detail: "Usada hace 3 días" },
];

export const SAMPLE_SESSIONS: Device[] = [
	{ id: "session_phone", name: "Este celular", detail: "Lima · ahora" },
	{ id: "session_chrome", name: "Chrome · Windows", detail: "Lima · hace 3 días" },
];
