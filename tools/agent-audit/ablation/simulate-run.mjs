#!/usr/bin/env node
/**
 * Deterministic stand-in for agent replicate when executing locally.
 * Implements T1/T2 correctly — used to validate grade.mjs probes.
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const task = process.argv[2];
const root = process.argv[3] || process.cwd();

if (task === "T1") {
	const path = join(root, "apps/mobile/src/features/home/today-spend.ts");
	const text = readFileSync(path, "utf8");
	if (!text.includes("overdraftLabel")) {
		const insert = `
/** Spanish line when the day number shows overspend. */
export function overdraftLabel(overCents: number): string | null {
	if (overCents <= 0) return null;
	return \`Te pasaste S/ \${formatCents(overCents)} hoy\`;
}
`;
		writeFileSync(
			path,
			text.replace(/export function dueLabel/, `${insert}\nexport function dueLabel`),
		);
	}
	const testPath = join(root, "apps/mobile/src/__tests__/today-spend.test.ts");
	let test = readFileSync(testPath, "utf8");
	if (!test.includes("overdraftLabel")) {
		test = test.replace('from "@/features/home/today-spend"', 'from "@/features/home/today-spend"');
		test = test.replace("envelopeFillPercent,", "envelopeFillPercent,\n\toverdraftLabel,");
		test += `
describe("overdraftLabel", () => {
	it("is null when not over", () => {
		expect(overdraftLabel(0)).toBeNull();
		expect(overdraftLabel(-100)).toBeNull();
	});
	it("formats overspend in Spanish", () => {
		expect(overdraftLabel(6_859)).toBe("Te pasaste S/ 68.59 hoy");
	});
});
`;
		writeFileSync(testPath, test);
	}
} else if (task === "T2") {
	const testPath = join(root, "packages/backend/__tests__/parse-movement-cents.test.ts");
	writeFileSync(
		testPath,
		`import { describe, expect, it } from "vitest";
import { ConvexError } from "convex/values";
import { MAX_MOVEMENT_CENTS } from "../shared/budget";
import { BAD_INPUT, MOVEMENT_TOO_LARGE, parseMovementCents } from "../convex/model/input";

describe("parseMovementCents", () => {
	it("rejects zero and negatives", () => {
		expect(() => parseMovementCents(0)).toThrow(ConvexError);
		expect(() => parseMovementCents(-1)).toThrow(BAD_INPUT);
	});
	it("rejects above max", () => {
		expect(() => parseMovementCents(MAX_MOVEMENT_CENTS + 1)).toThrow(MOVEMENT_TOO_LARGE);
	});
	it("accepts valid cents", () => {
		expect(parseMovementCents(150)).toBe(150);
	});
});
`,
	);
}

execSync(`node tools/agent-audit/ablation/grade.mjs --task ${task} --dir ${root}`, {
	stdio: "inherit",
	cwd: root,
});
