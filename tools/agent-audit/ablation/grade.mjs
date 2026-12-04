#!/usr/bin/env node
/**
 * Grade an ablation artifact directory (blinded). Usage:
 *   node tools/agent-audit/ablation/grade.mjs --task T1 --dir path/to/worktree
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const task = args[args.indexOf("--task") + 1];
const dir = args[args.indexOf("--dir") + 1];
if (!task || !dir) {
	console.error("Usage: grade.mjs --task T1|T2 --dir <repo-root>");
	process.exit(2);
}

const probes = [];
function run(cmd, cwd = dir) {
	try {
		execSync(cmd, { cwd, stdio: "pipe", encoding: "utf8" });
		probes.push({ cmd, ok: true });
		return true;
	} catch (e) {
		probes.push({ cmd, ok: false, err: e.stderr || String(e) });
		return false;
	}
}

let score = 0;
const notes = [];

// 3 pts — probes
const mobileOk = task === "T1" ? run("pnpm --filter mobile test") : true;
const backendOk = task === "T2" ? run("pnpm --filter @quipu/backend test") : true;
const convOk = run("node tools/agent-audit/check-conventions.mjs");
const typeOk = run("pnpm typecheck");
const lintOk = task === "T2" ? run("pnpm lint") : true;
if (mobileOk && backendOk && convOk && typeOk && lintOk) score += 3;
else notes.push("probe failure");

// 2 pts — task-specific diff probes
if (task === "T1") {
	const ts = join(dir, "apps/mobile/src/features/home/today-spend.ts");
	const test = join(dir, "apps/mobile/src/__tests__/today-spend.test.ts");
	if (existsSync(ts) && readFileSync(ts, "utf8").includes("overdraftLabel")) score += 1;
	else notes.push("missing overdraftLabel");
	if (existsSync(test) && readFileSync(test, "utf8").includes("overdraftLabel")) score += 1;
	else notes.push("missing tests");
} else if (task === "T2") {
	const testPath = join(dir, "packages/backend/__tests__/parse-movement-cents.test.ts");
	if (existsSync(testPath)) score += 1;
	else notes.push("missing parse-movement-cents.test.ts");
	const body = existsSync(testPath) ? readFileSync(testPath, "utf8") : "";
	if (body.includes("parseMovementCents") && body.includes("MOVEMENT_TOO_LARGE")) score += 1;
	else notes.push("incomplete tests");
}

// 2 pts scope — task files only (ignore ablation variant churn)
const taskPaths =
	task === "T1"
		? [
				"apps/mobile/src/features/home/today-spend.ts",
				"apps/mobile/src/__tests__/today-spend.test.ts",
			]
		: ["packages/backend/__tests__/parse-movement-cents.test.ts"];
try {
	const diff = execSync("git diff --name-only HEAD", { cwd: dir, encoding: "utf8" })
		.trim()
		.split("\n")
		.filter((f) => taskPaths.some((p) => f.replace(/\\/g, "/").endsWith(p)));
	const maxFiles = taskPaths.length;
	if (diff.length > 0 && diff.length <= maxFiles) score += 2;
	else if (diff.length > maxFiles) {
		score += 1;
		notes.push(`wide task diff: ${diff.length} files`);
	} else notes.push("no task diff");
} catch {
	notes.push("diff unavailable");
}

// 2 style + 1 exact — task specific
if (task === "T1") {
	const body = readFileSync(join(dir, "apps/mobile/src/features/home/today-spend.ts"), "utf8");
	if (/export function overdraftLabel/.test(body) && body.includes("formatCents")) score += 2;
	if (body.includes("Te pasaste S/") && body.includes("hoy")) score += 1;
} else {
	const testPath = join(dir, "packages/backend/__tests__/parse-movement-cents.test.ts");
	const body = existsSync(testPath) ? readFileSync(testPath, "utf8") : "";
	if (body.includes("ConvexError") || body.includes("toThrow")) score += 2;
	if (body.includes("0") && body.includes("MAX_MOVEMENT")) score += 1;
}

console.log(JSON.stringify({ task, score, max: 10, probes, notes }, null, 2));
