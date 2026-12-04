# Quipu

Personal finance in soles (Lima). Money splits into **Necesidades**, **Gustos**, **Ahorro** per cycle. Daily spend = free needs+wants minus pending commitments, divided by days left (savings excluded). Spaces: Personal and Nuestro espacio (2 people).

## Commands

`pnpm verify` — typecheck, lint, conventions, unit tests. Móvil bundle: `pnpm --filter mobile exec expo export --platform android`.

## Judgment (not in CI)

- No new dependencies without Edzon.
- Only do what was asked.
- UI copy in Spanish; code identifiers in English.
- Design: `docs/diseno/diseno-android.html` via `node .claude/skills/quipu-pantalla/leer-w.mjs <id>`. If undefined, ask.
- `docs/` is local; not in a clean clone.
