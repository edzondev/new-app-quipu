## Stack

- Quipu es un monorepo pnpm con TypeScript estricto.
- Móvil en `apps/mobile` con Expo, React Native y Expo Router.
- EAS para compilaciones y actualizaciones OTA.
- Uniwind con `className` y tokens de `apps/mobile/src/global.css`.
- Web en `apps/web` con Vite y React.
- React Compiler activo.
- Backend en `packages/backend` con Convex.
- IA: planificada para una fase posterior (interpretar lo que dice el usuario y extraer varios movimientos desde Convex). En v1 el intérprete de voz corre en el teléfono. No agregues IA en el servidor hasta que una tarea lo pida.
- Datos en móvil solo mediante hooks de Convex. TanStack Query solo en web.
- Formularios en móvil con `@tanstack/react-form` mediante `createFormHook` (`apps/mobile/src/lib/form.tsx`): campos reutilizables con su error en ámbar y `useOneAtATime` contra el doble envío.
- Better Auth sobre Convex para autenticación.
- Polar para pagos. Solo su webhook cambia el estado de pago.
- Zod en los límites de entrada.
- Pruebas con Vitest en backend y móvil, y `node:test` en web.
- Cloudflare con la CLI `cf` y `cloudflare.config.ts`, sin Wrangler.
- CI con GitHub Actions.

## Reglas no negociables

- Mantén el backend mínimo. Borra antes de abstraer. Evita la arquitectura hexagonal, onion o modular, los patrones extra y las capas preventivas.
- Pide autorización antes de crear tablas, campos o carpetas.
- Organiza por feature, sin carpetas por capas. En `app/` deja solo rutas delgadas que importen la pantalla de su feature.
- Para importar desde otra feature usa solo su `index`.
- Sin `any` ni `as`. Usa Zod solo en el borde para entradas de usuario, webhooks y argumentos de Convex.
- Reserva `try/catch` para el borde. Deja que los errores se propaguen desde las funciones internas.
- En móvil usa solo `className` de Uniwind con tokens de `src/global.css`. Sin `StyleSheet`, colores hexadecimales ni clases construidas concatenando o interpolando cadenas.
- Evita `useMemo`, `useCallback` y `memo` manuales salvo que demuestres que React Compiler omite la optimización (bailout).
- Muestra los errores en línea y en ámbar. Nunca en rojo ni con toasts.
- Reproduce el diseño al pie de la letra. No inventes lógica, formato, interfaz ni textos legales. Pregunta si falta una definición.

## Antes de tocar código

Lista los archivos que vas a crear o cambiar y explica el motivo de cada uno.

## Comandos

Ejecuta desde la raíz, en este orden.

```sh
pnpm run lint
pnpm --filter web run generate-routes
pnpm run typecheck
pnpm test
pnpm run build
```

## Terminado

Lint, tipos, pruebas y build deben estar en verde. Si falla algún comando, no abras un PR. Revisa tu propio diff en el mismo PR antes de entregarlo.

## Ramas

Usa `feature/*` para funcionalidades y `bugfix/*` para correcciones. Mantén un solo PR por tarea.

## Skills

- `quipu-codigo-simple` al escribir, simplificar o revisar código de Quipu.
- `quipu-verificar` antes de dar por terminada una tarea y antes de abrir o actualizar un PR.
- `vercel-react-native-skills` al implementar componentes, listas o interacciones en React Native.
- `expo-project-structure` al decidir dónde ubicar archivos nuevos en Expo, respetando la estructura por feature.
- `expo-router` al definir rutas, layouts y navegación móvil.
- `uniwind` al aplicar estilos y tokens móviles con `className`.
- `convex` al trabajar con consultas, mutaciones, esquemas o el webhook en Convex.
- `convex-authz` al revisar identidad, permisos y acceso a datos de cada usuario.
- Si una skill contradice este archivo, manda este archivo (estructura por feature, uniwind, sin memo manual).

## Fuentes de verdad

- El diseño no vive en el repo: Edzon lo mantiene en local dentro de `docs/` (excluido de git). Pídele la pantalla a reproducir. Mira únicamente la pantalla solicitada y reproduce su diseño visual con fidelidad. No leas el HTML completo ni crees scripts para leerlo. No deduzcas del diseño reglas de negocio, contratos de datos ni alcance.
- Aún no existe un documento de corte de producto. Sigue el alcance explícito de la tarea y pregunta si falta una decisión de producto.

## El agente nunca

- Instala dependencias sin pedir permiso.
- Crea capas o carpetas `shared`.
- Toca secretos o archivos `.env`.
- Hace push a `main` o `develop`.
- Hace merge.
