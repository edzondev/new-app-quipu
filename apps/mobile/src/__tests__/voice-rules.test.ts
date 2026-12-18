import { describe, expect, test } from "vitest";
import { pickLocale, pickTranscript } from "@/features/register/voice-rules";

describe("pickLocale", () => {
	test("prefers Peruvian Spanish installed on the phone", () => {
		expect(pickLocale(["en-US", "es-ES", "es-PE"], ["en-US", "es-ES", "es-PE", "es-MX"])).toEqual({
			lang: "es-PE",
			installed: true,
		});
	});

	test("an installed Spanish wins over a better one that is not installed", () => {
		expect(pickLocale(["es-ES"], ["es-PE", "es-ES"])).toEqual({ lang: "es-ES", installed: true });
	});

	test("follows es-PE, es-419, es-US, es-MX, es-ES and then any Spanish", () => {
		expect(pickLocale([], ["es-ES", "es-MX", "es-US"])).toEqual({
			lang: "es-US",
			installed: false,
		});
		expect(pickLocale([], ["es-ES", "es-419"])).toEqual({ lang: "es-419", installed: false });
		expect(pickLocale([], ["en-US", "es-CO"])).toEqual({ lang: "es-CO", installed: false });
	});

	test("reads locales written with an underscore", () => {
		expect(pickLocale(["es_PE"], [])).toEqual({ lang: "es_PE", installed: true });
	});

	test("without a list (Android 12 and earlier) it listens in es-PE", () => {
		expect(pickLocale([], [])).toEqual({ lang: "es-PE", installed: false });
	});
});

describe("pickTranscript", () => {
	test("takes the first alternative with an amount", () => {
		expect(pickTranscript(["taxi 12", "taxi 12.50"])).toBe("taxi 12");
		expect(pickTranscript(["taxi", "taxi 12.50"])).toBe("taxi 12.50");
	});

	test("without amounts it keeps the first one", () => {
		expect(pickTranscript(["taxi doce", "taxi dos"])).toBe("taxi doce");
		expect(pickTranscript([])).toBe("");
	});
});
