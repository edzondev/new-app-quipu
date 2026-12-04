#!/usr/bin/env node
/**
 * Swap instruction set in a worktree for ablation. Example:
 *   node tools/agent-audit/ablation/prepare-variant.mjs --variant C --root .
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const variant = args[args.indexOf("--variant") + 1];
const root = args[args.indexOf("--root") + 1] || process.cwd();
const here = join(root, "tools/agent-audit/ablation");
const variants = join(here, "variants");

if (!["A", "B", "C"].includes(variant)) {
	console.error("variant must be A, B, or C");
	process.exit(2);
}

const agentsDest = join(root, "AGENTS.md");

if (variant === "A") {
	console.log("A: leave tree unchanged");
	process.exit(0);
}

if (variant === "C") {
	cpSync(join(variants, "AGENTS.minimal.md"), agentsDest);
	const skills = join(root, ".claude/skills");
	if (existsSync(skills)) {
		for (const name of readdirSync(skills)) {
			if (name !== ".gitkeep") rmSync(join(skills, name), { recursive: true, force: true });
		}
	}
	const rules = join(root, ".claude/rules");
	if (existsSync(rules)) {
		for (const name of readdirSync(rules)) {
			rmSync(join(rules, name), { force: true });
		}
	}
	writeFileSync(join(root, "CLAUDE.md"), "# Quipu\n\nSee AGENTS.md.\n");
	console.log("C: minimal AGENTS only");
	process.exit(0);
}

// B — domain
cpSync(join(variants, "AGENTS.domain.md"), agentsDest);
const keepSkills = new Set([
	"start-flow",
	"quipu-backend",
	"quipu-cerrar-unidad",
	"quipu-estado",
	"quipu-pantalla",
	"quipu-revision",
	"verify-quipu",
	"uniwind",
	"convex-reviewer",
]);
const skillsDir = join(root, ".claude/skills");
if (existsSync(skillsDir)) {
	for (const name of readdirSync(skillsDir)) {
		if (!keepSkills.has(name)) rmSync(join(skillsDir, name), { recursive: true, force: true });
	}
}
console.log("B: domain AGENTS + quipu skills + rules");
