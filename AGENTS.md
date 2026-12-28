## Lo que no se ve en el código

- El diseño no vive en el repo. Edzon lo mantiene en local dentro de `docs/` (excluido de git). Pídele la pantalla a reproducir y mira solo esa, sin leer el HTML completo ni crear scripts para leerlo: el resto gasta contexto y no aplica a la tarea. Del diseño no se deducen reglas de negocio, contratos de datos ni alcance.
- Aún no existe un documento de corte de producto. Sigue el alcance explícito de la tarea y pregunta si falta una decisión de producto.
- La guía de lo que sigue está en Notion: [Hoja de ruta — Quipu](https://app.notion.com/p/44486a7356a68110a61ae9a58a400632). Léela antes de empezar una función nueva. No autoriza a construir: sus «Propuestas» y lo que «Requiere autorización» los aprueba Edzon.
- La IA corre solo en Convex: `interpreter.ts` lee la frase y `embeddings.ts` busca por significado. El teléfono reconoce la voz y envía el texto. La IA nunca guarda un movimiento: la persona lo confirma. La búsqueda por significado nunca se usa para sumas, saldos ni totales.
- Solo el webhook de Polar cambia el estado de pago, porque es el único origen verificado. Nada del cliente puede marcar un pago.
- Cloudflare se maneja con la CLI `cf` y `cloudflare.config.ts`, no con Wrangler.
- Cada push a `master` despliega a develop y cada tag `v*` despliega a producción.

## Reglas

- Mantén el backend mínimo. Borra antes de abstraer, sin arquitectura hexagonal, onion o modular ni capas preventivas: cada capa extra es código que alguien tiene que mantener sin que haga falta todavía.
- Pide autorización antes de crear tablas, campos o carpetas, porque cambian el esquema de Convex o la estructura del repo.
- Organiza por feature, sin carpetas por capas ni `shared`. En `app/` deja solo rutas delgadas que importen la pantalla de su feature. Desde otra feature importa solo su `index`, para que cada una exponga lo mínimo.
- Sin `any` ni `as`, porque apagan el chequeo de TypeScript justo donde podría fallar.
- Usa Zod solo en el borde (entradas de usuario, webhooks y argumentos de Convex). Adentro los datos ya llegan validados.
- Reserva `try/catch` para el borde y deja que los errores se propaguen desde las funciones internas, para que no se pierdan en silencio.
- En móvil, los datos van solo por los hooks de Convex. TanStack Query es solo para web.
- Formularios móviles con `createFormHook` de `apps/mobile/src/lib/form.tsx`, que ya trae los campos con su error en ámbar y el botón de enviar desactivado mientras envía, contra el doble envío.
- En móvil usa solo `className` de Uniwind con tokens de `apps/mobile/src/global.css`. Sin `StyleSheet` ni colores hexadecimales, para que el tema se aplique en todas partes. Tampoco construyas clases concatenando o interpolando cadenas, porque Uniwind no las detecta al compilar.
- No escribas `useMemo`, `useCallback` ni `memo` a mano: React Compiler ya memoriza. Solo si demuestras que el compilador omite ese componente (bailout).
- Muestra los errores en línea y en ámbar, nunca en rojo ni con toasts. Es una decisión de diseño.
- Reproduce el diseño al pie de la letra. No inventes lógica, formato, interfaz ni textos legales, porque son decisiones de producto. Pregunta si falta una definición.

## Antes de tocar código

Lista los archivos que vas a crear o cambiar y el motivo de cada uno, para que Edzon apruebe el alcance antes de que se escriba.

## Terminado

Desde la raíz, en este orden, todo en verde:

```sh
pnpm run lint
pnpm --filter web run generate-routes
pnpm run typecheck
pnpm test
pnpm run build
```

Si algo falla, no abras el PR. Revisa tu propio diff antes de entregarlo.

## Ramas y permisos

- Usa `feature/*` para funcionalidades y `bugfix/*` para correcciones, con un solo PR por tarea.
- No hagas push a `master` ni crees tags `v*`, porque despliegan solos. El merge lo hace Edzon.
- Pide permiso antes de instalar dependencias.
- No abras secretos ni archivos `.env`.

## Skills

Están en `.agents/skills/<nombre>/SKILL.md`. Léelas cuando toque:

- `quipu-codigo-simple` al escribir, simplificar o revisar código.
- `quipu-verificar` antes de dar por terminada una tarea y antes de abrir o actualizar un PR.
- `vercel-react-native-skills` para componentes, listas o interacciones en React Native.
- `expo-project-structure` para decidir dónde va un archivo nuevo en Expo.
- `expo-router` para rutas, layouts y navegación móvil.
- `uniwind` para estilos y tokens móviles.
- `convex` para consultas, mutaciones, esquemas o el webhook.
- `convex-authz` para identidad, permisos y acceso a los datos de cada usuario.

Si una skill contradice este archivo, manda este archivo.
