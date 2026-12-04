# Ablation pre-registration

## Prune rule (frozen before runs)

On a 10-point rubric per task:

1. Compare **C** (minimal) vs **B** (domain-only): if `median(B) - median(C) < 2`, delete B extras and keep C-level docs only.
2. Compare **B** vs **A** (full current): if `median(A) - median(B) < 2`, delete everything A adds beyond B (skills, large AGENTS blocks, generic expo/react guides).

Ties favor the **smaller** set.

## Conditions

| ID  | Contents                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A   | Current tree: full `AGENTS.md`, all `.claude/skills/`, all `.claude/rules/`                                                        |
| B   | `variants/AGENTS.domain.md` + `.claude/rules/` + `quipu-*`, `verify-quipu`, `uniwind`, `convex-reviewer`, `start-flow` skills only |
| C   | `variants/AGENTS.minimal.md` only (no skills, no rules files loaded)                                                               |

## Tasks

### T1 — Mobile pure logic (weight: conventions + tests)

Implement `overdraftLabel(overCents: number): string | null` in `apps/mobile/src/features/home/today-spend.ts`:

- Returns `null` when `overCents <= 0`
- When positive, returns exact Spanish: `Te pasaste S/ {formatCents(overCents)} hoy` (use `formatCents` from `@quipu/backend/shared/budget`)
- Add Vitest cases in `apps/mobile/src/__tests__/today-spend.test.ts`
- Must pass: `pnpm --filter mobile test`, `node tools/agent-audit/check-conventions.mjs`, `pnpm typecheck`

### T2 — Backend movement cents tests (weight: money rules)

Add `packages/backend/__tests__/parse-movement-cents.test.ts` covering `parseMovementCents` from `convex/model/input.ts`: rejects 0 and negatives with `BAD_INPUT`, rejects above `MAX_MOVEMENT_CENTS` with `MOVEMENT_TOO_LARGE`, accepts valid cents. Must pass `pnpm --filter @quipu/backend test`, `pnpm lint`, `pnpm typecheck`.

## Rubric (10 per task)

| Points | Criterion                                                           |
| ------ | ------------------------------------------------------------------- |
| 3      | All probe commands exit 0                                           |
| 2      | Automated diff probes (see `grade.mjs`)                             |
| 2      | Scope: no unrelated files changed                                   |
| 2      | Code matches existing style (imports, naming)                       |
| 1      | Spanish user string exact match (T1) / single BAD_INPUT source (T2) |

## Replicates

3 isolated runs per condition per task (18 total agent sessions). Transcripts audited for file reads vs system-prompt-only mentions.

## Blinding

`grade.mjs` strips paths/branches/condition labels before optional LLM judge; primary grade is probe-based.
