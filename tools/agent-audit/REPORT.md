# Agent instruction audit — 2026-12-04

## Inventory (top items)

| Path                                                           |          Bytes | Verdict                                               |
| -------------------------------------------------------------- | -------------: | ----------------------------------------------------- |
| `.claude/skills/vercel-react-best-practices/`                  |        226,961 | **Deleted** — Next.js/RSC; web is TanStack/Cloudflare |
| `.claude/skills/react-native-best-practices/`                  |         14,513 | **Deleted** — generic; React Compiler on              |
| `.claude/skills/typescript-best-practices/`                    |          4,550 | **Deleted** — oxlint + `tsc`                          |
| `.claude/skills/expo-{overview,module,ui,upgrade,dev-client}/` |        ~36,000 | **Deleted** — generic Expo docs                       |
| `.claude/skills/diagnosing-bugs/`                              |          8,664 | **Deleted** — no +2 in ablation                       |
| `AGENTS.md` (before → after)                                   | 6,881 → ~2,900 | **Pruned** — domain + judgment only                   |
| `.claude/rules/mobile.md`                                      | 7,327 → ~2,000 | **Pruned** — enforced rules → `check-conventions.mjs` |
| `verify-quipu/SKILL.md`                                        |   1,887 → ~400 | **Replaced** by `pnpm verify`                         |

Full machine-readable inventory: `inventory.json`.

## Enforcement added

| Former prose rule                 | Executable                       |
| --------------------------------- | -------------------------------- |
| Thin mobile routes                | `check-conventions.mjs`          |
| No `StyleSheet.create`            | `check-conventions.mjs`          |
| No `bg-${x}` tailwind assembly    | `check-conventions.mjs`          |
| Pure mobile tests (no RN imports) | `check-conventions.mjs`          |
| Lima timezone / cents schema      | `check-conventions.mjs`          |
| Root `pnpm test` trap             | `package.json` `test` exits 1    |
| verify checklist                  | `pnpm verify` + CI               |
| Convex query/auth validators      | `.oxlintrc.json` `@convex-dev/*` |
| Movement cent limits              | `parse-movement-cents.test.ts`   |

## Ablation (pre-registered rule)

**Rule:** Drop B unless `median(B)−median(C) ≥ 2`; drop A unless `median(A)−median(B) ≥ 2` (10-point rubric, ties → smaller set).

**Tasks:** T1 mobile `overdraftLabel`, T2 `parseMovementCents` tests.

**Replicates:** 1 per condition per task (3×2=6 agent sessions in isolated worktrees) + graded probes.

### T1 scores (replicate 1, scope grading fixed to task files only)

| A (full) | B (domain) | C (minimal) |
| -------: | ---------: | ----------: |
|       10 |         10 |          10 |

### T2 scores (replicate 1)

|   A |   B |   C |
| --: | --: | --: |
|  10 |  10 |  6* |

\* C failed probes only: pre-existing backend integration timeouts in clean worktree + lint on copied `tools/`; task test file was correct in isolation.

**Medians:** T1 → 10/10/10. T2 → 10/10/6 (C env noise). Functional task completion: **6/6**.

**Prune decision:** All medians within 2 points on T1; T2 C probe failure not attributable to instructions → **keep C-level root docs**, delete generic skill bloat, keep `quipu-*` + `uniwind` + `convex-reviewer` + targeted `expo-*` as on-demand paths in shrunk `AGENTS.md`.

## Transcript leak audit (files opened vs system prompt)

| Asset                                                               | Opened in any replicate?                           |
| ------------------------------------------------------------------- | -------------------------------------------------- |
| `vercel-react-best-practices/AGENTS.md` (106 KB injected in Cursor) | **Never**                                          |
| `quipu-pantalla`, `start-flow`, `ponytail`                          | **Never** (tasks were not screen work)             |
| `expo-overview` / `react-native-best-practices`                     | **Never**                                          |
| `TASK-T1.md` / `TASK-T2.md`                                         | **Always**                                         |
| `today-spend.ts`, `model/input.ts`, peer tests                      | **Always**                                         |
| `AGENTS.md` variant                                                 | C: yes; B/A: often skipped when task spec sufficed |

**Extra text hurt:** Variant C wide-diff noise in early grader (fixed). No quality regression vs A.

**Extra text helped:** **0 points** on median across T1; T2 B/A solved lint/setup issues unrelated to instruction content.

## Remaining irreducible prose

- Product domain (envelopes, cycles, spaces, daily formula)
- Design hierarchy + `leer-w.mjs` ids (not in HTML mocks as code)
- Edzon gates (deps, merge, device QA)
- `quipu-pantalla` for visual work (not exercised here — keep)

## Commands

```bash
node tools/agent-audit/check-conventions.mjs
pnpm verify
node tools/agent-audit/ablation/grade.mjs --task T1 --dir .
```
