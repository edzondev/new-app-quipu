---
paths:
  - "apps/mobile/src/**"
---

# Móvil (Expo)

**Enforced in CI:** `pnpm check:conventions` (rutas finas, tests puros, tailwind maps, sin `StyleSheet.create`).

## Estructura

Referencias: `features/home/`. Ruta en `src/app/` = una línea reexport. Pantalla en `src/features/<módulo>/`: orquestador corto, un componente exportado por archivo, lógica pura en `.ts`, datos en hooks `use-*`.

## UI

- Uniwind + tokens `global.css`. Mapas de clases completas (`lib/envelope-dot.ts`), nunca `bg-${x}`.
- Textos del diseño: `node .claude/skills/quipu-pantalla/leer-w.mjs <id>`
- `LoadBoundary` para O1–O3. `SpaceGate` en pestañas por espacio. `useEnsureOpen` solo en pantalla que abre ciclo.
- React Query: `useQuery(convexQuery(...))`; suspense + `LoadBoundary` cuando carga la pantalla.
- Doble toque: `lib/use-single-flight.ts`.
- Toques 44px (`min-h-11`), accesibilidad en `Pressable`. Listas largas: `FlatList`/`SectionList`.

## Lo que no automatiza CI

- Animaciones: skill `expo-animation` antes de Reanimated.
- Pantalla nueva: skill `quipu-pantalla` + HTML Android.
- Dispositivo: Edzon recorre claro/oscuro, fuente grande, 360 dp.
