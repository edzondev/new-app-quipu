#!/usr/bin/env node
/**
 * Mechanical checks for rules formerly duplicated in AGENTS.md and .claude/rules/.
 * Run: node tools/agent-audit/check-conventions.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "../..");
const errors = [];

function walk(dir, pred) {
	const out = [];
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		const st = statSync(path);
		if (st.isDirectory()) {
			if (name === "node_modules" || name === "dist" || name === ".git") continue;
			out.push(...walk(path, pred));
		} else if (pred(path)) out.push(path);
	}
	return out;
}

function rel(p) {
	return relative(root, p).replace(/\\/g, "/");
}

function read(p) {
	return readFileSync(p, "utf8");
}

// --- package.json ---
const pkg = JSON.parse(read(join(root, "package.json")));
if (!pkg.engines?.node?.includes("24")) {
	errors.push("package.json: engines.node must require >=24");
}
if (pkg.scripts?.test && !String(pkg.scripts.test).includes("exit(1)")) {
	errors.push(
		"package.json: scripts.test must fail fast (root has no test suite); use verify script instead",
	);
}

// --- mobile thin routes ---
const appDir = join(root, "apps/mobile/src/app");
const routeFiles = walk(appDir, (p) => p.endsWith(".tsx") && !p.endsWith("_layout.tsx"));
const routeExport =
	/^export\s+\{\s*\w+Screen\s+as\s+default\s+\}\s+from\s+"@\/features\/[^"]+";?\s*$/;
for (const file of routeFiles) {
	const text = read(file).replace(/\r\n/g, "\n").trim();
	const lines = text.split("\n");
	if (lines.length > 2 || !routeExport.test(text)) {
		errors.push(
			`${rel(file)}: route must be a single re-export (see apps/mobile/src/app/register.tsx)`,
		);
	}
}

// --- mobile: no StyleSheet.create (absoluteFill overlay is allowed) ---
const mobileSrc = join(root, "apps/mobile/src");
for (const file of walk(mobileSrc, (p) => /\.(tsx?|jsx?)$/.test(p))) {
	const text = read(file);
	if (text.includes("StyleSheet.create")) {
		errors.push(`${rel(file)}: use Uniwind className, not StyleSheet.create`);
	}
}

// --- mobile: no bg-${var} style class assembly (use ENVELOPE_DOT-style maps) ---
const dynamicTailwindToken = /`[^`]*(?:bg|text|border|accent)-\$\{/;
for (const file of walk(mobileSrc, (p) => p.endsWith(".tsx"))) {
	const text = read(file);
	if (dynamicTailwindToken.test(text)) {
		errors.push(
			`${rel(file)}: do not assemble tailwind tokens with \${}; use a const map of full class strings`,
		);
	}
}

// --- mobile pure tests: no react-native / expo in __tests__ ---
const testDir = join(mobileSrc, "__tests__");
for (const file of walk(testDir, (p) => p.endsWith(".test.ts"))) {
	const text = read(file);
	if (/from\s+["'](?:react-native|expo)/.test(text)) {
		errors.push(`${rel(file)}: pure logic tests must not import react-native or expo-*`);
	}
}

// --- shared dates: Lima timezone ---
const datesPath = join(root, "packages/backend/shared/dates.ts");
if (!read(datesPath).includes("America/Lima")) {
	errors.push("packages/backend/shared/dates.ts: must use America/Lima timeZone");
}

// --- money: integer cents schema in shared ---
const budgetPath = join(root, "packages/backend/shared/budget.ts");
if (!read(budgetPath).includes("centsSchema")) {
	errors.push("packages/backend/shared/budget.ts: cents must use shared centsSchema");
}

if (errors.length) {
	console.error("Convention check failed:\n");
	for (const e of errors) console.error(`  - ${e}`);
	process.exit(1);
}
console.log("Convention check passed.");
