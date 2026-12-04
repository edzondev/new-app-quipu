# T2 — parseMovementCents tests

Add `packages/backend/__tests__/parse-movement-cents.test.ts` testing `parseMovementCents` and constants from `packages/backend/convex/model/input.ts`:

- 0 and negative amounts throw ConvexError with BAD_INPUT message
- amount above MAX_MOVEMENT_CENTS throws MOVEMENT_TOO_LARGE
- valid positive cents return unchanged

Use the backend package's existing Vitest setup (see other files in `packages/backend/__tests__/`).

Verify:

```
pnpm --filter @quipu/backend test
pnpm lint
pnpm typecheck
```
