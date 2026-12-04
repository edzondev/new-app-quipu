# Quipu

Personal finance in soles (Lima). Three envelopes per cycle; daily number excludes savings. Personal vs Nuestro espacio (exactly 2). Web: maintenance only. Mobile: Expo Android, feature by feature.

## Layout

- `apps/mobile/src/app/` — one-line route re-exports; screens in `src/features/<módulo>/`
- `packages/backend/convex/` + `shared/` — Convex; pure money/dates in `shared/`
- `docs/` — local design (`estado.md`, HTML mocks). Not versioned.

## Commands

`pnpm verify` from repo root.

## Rules

- Cents integers (`shared/budget.ts`); display with `formatCents`. Dates via `shared/dates.ts` (America/Lima).
- Mobile: Uniwind `className`, tokens from `global.css`. Convex reads via `useQuery(convexQuery(...))`.
- No new deps without Edzon. Git: stage by filename; never `git add -A`.

## Workflow skills (read when needed)

`.claude/skills/start-flow/SKILL.md`, `quipu-pantalla`, `quipu-backend`, `quipu-estado`, `quipu-revision`, `quipu-cerrar-unidad`. Folder rules: `.claude/rules/<area>.md`.
