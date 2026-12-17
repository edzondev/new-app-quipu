import { safeRedirect } from "./safe-redirect.ts";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
describe("safeRedirect, as reloadTo and the auth routes use it", () => {
	test("keeps internal paths with their query and hash as they are", () => {
		for (const path of [
			"/home",
			"/onboarding?redirect=%2Fhome",
			"/movements#hoy",
			"/eliminar-cuenta",
		]) {
			assert.equal(safeRedirect(path), path);
		}
	});

	test("sends to Inicio whatever a browser could read as another host", () => {
		for (const value of [
			"/\t/evil.com",
			"/\n/evil.com",
			"/\r/evil.com",
			"\t//evil.com",
			"/\\evil.com",
			"/home\\..\\\\evil.com",
			"//evil.com/home",
			"//quipu.invalid/home",
			"//[",
			"///evil.com",
			"/\u0000/evil.com",
			"https://evil.com/home",
			"javascript:alert(1)",
			" /home",
		]) {
			assert.equal(safeRedirect(value), "/home");
		}
	});
});
