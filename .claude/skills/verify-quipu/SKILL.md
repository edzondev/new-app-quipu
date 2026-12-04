---
name: verify-quipu
description: Comprueba un cambio de Quipu antes de darlo por listo. Ejecuta pnpm verify desde la raíz; bundle móvil y e2e web solo cuando aplique.
---

# Verificar Quipu

```bash
pnpm verify
```

- Si tocaste UI móvil: `pnpm --filter mobile exec expo export --platform android`
- e2e web solo si Edzon lo pide: `pnpm --filter web e2e` (ver `.claude/rules/tests.md`)
- Móvil en dispositivo: anota «pendiente de Edzon» y qué recorrer (claro/oscuro, fuente grande, 360 dp)
