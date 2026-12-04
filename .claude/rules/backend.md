---
paths:
  - "packages/backend/convex/**"
  - "packages/backend/shared/**"
---

# Backend (Convex)

**Enforced:** oxlint `@convex-dev/*` (validators, auth, no filter/collect). Cents: `movementCentsSchema` / `parseMovementCents` + `__tests__/parse-movement-cents.test.ts`.

## Auth y espacio

- Espacio desde sesión: `requireOpenCycle`, `requireSpace`, `requireOwnOpenRow`.
- `ConvexError` en español para el usuario.

## Dinero

- Céntimos enteros; sobres vía `patchEnvelope` o `shared/budget.ts`.
- Consultas con `.withIndex` + `.first()` / `.take(n)`; índices en `schema.ts`.

## DRY

- Un solo sitio para mensajes y validación (`model/input.ts`, `shared/*`).
