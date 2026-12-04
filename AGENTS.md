<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Quipu

Finanzas personales en soles (Lima). Tres sobres por ciclo: Necesidades, Gustos, Ahorro. El número del día usa solo Necesidades + Gustos libres, menos compromisos por pagar, entre los días que quedan. Espacios: Personal y Nuestro espacio (exactamente 2 personas). Web: solo bugs y ajustes. Móvil: Expo Android, pantalla por pantalla.

## Verificación

`pnpm verify` — typecheck, oxlint, convenciones (`tools/agent-audit/check-conventions.mjs`), tests backend y móvil. Bundle móvil antes de cerrar pantalla: `pnpm --filter mobile exec expo export --platform android`.

## Diseño

1. Móvil: `docs/diseno/diseno-android.html` (manda). Pantalla a pantalla: `node .claude/skills/quipu-pantalla/leer-w.mjs <id>`.
2. Web: `docs/diseno/inventario-pantallas-web.md`.

Si no está definido, pregunta. `docs/` es local (no en clon limpio); en worktree: `$(git rev-parse --path-format=absolute --git-common-dir)/../docs`.

## Flujo

- Unidad de trabajo: `.claude/skills/start-flow/SKILL.md`
- Estado del proyecto: `.claude/skills/quipu-estado/SKILL.md` → `docs/estado.md`
- Pantalla / Convex / revisión / PR: skills `quipu-*` en `.claude/skills/`
- Convenciones por carpeta: `.claude/rules/`

## Judgment (no automatizable)

- Sin dependencias nuevas sin permiso de Edzon. Skills de Expo/Uniwind no son permiso.
- Solo lo pedido; sin estados para casos imposibles hoy.
- Un PR por unidad; merge solo con permiso de Edzon.
- Git: agrega por nombre (`git add <archivo>`); nunca `git add -A`, `restore`, `stash`, `clean`. No subas `docs/` ni HTML de diseño.
- Móvil visual: Edzon prueba en dispositivo; dile qué recorrer.
