# T1 — overdraftLabel

Implement `overdraftLabel(overCents: number): string | null` in `apps/mobile/src/features/home/today-spend.ts`:

- Returns `null` when `overCents <= 0`
- When positive, returns exactly: `Te pasaste S/ ${formatCents(overCents)} hoy` using `formatCents` from `@quipu/backend/shared/budget`
- Export the function
- Add Vitest cases in `apps/mobile/src/__tests__/today-spend.test.ts` (import from today-spend)

Do not change unrelated files.

Verify:

```
pnpm --filter mobile test
node tools/agent-audit/check-conventions.mjs
pnpm typecheck
```
