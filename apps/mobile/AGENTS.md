# App móvil (Expo)

Sigue las reglas de `AGENTS.md` en la raíz (estructura por feature, rutas delgadas en `src/app/`, uniwind).

SDK: versión de `expo` en `package.json` → [documentación del SDK](https://docs.expo.dev/versions/latest/).

- Paquetes: `pnpm expo install`, nunca `pnpm add`
- No edites `android/` ni `ios/` a mano
- Dev client para módulos nativos: `pnpm --filter mobile android`

End-to-end tests use e2e; read .agents/skills/e2e/SKILL.md before writing or running one.
