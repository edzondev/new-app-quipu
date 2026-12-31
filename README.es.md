<p align="center">
  <img src="apps/web/public/favicon.svg" width="104" alt="Quipu" />
</p>

<h1 align="center">Quipu</h1>

<p align="center">
  <strong>¿Cuánto puedo gastar hoy?</strong><br>
  Reparte tu plata en tres sobres y deja el ahorro fuera de la cuenta diaria.
</p>

<p align="center">
  <a href="https://quipu-finance.app/">Abrir Quipu</a> ·
  <a href="#desarrollo-local">Desarrollo local</a> ·
  <a href="README.md">Read in English</a>
</p>

<p align="center">
  <img src="demo.svg" width="1000" alt="Ejemplo con diez días por delante y sin gastos hoy. Solo cuentan los dos primeros sobres." /><br>
  <sub>Ejemplo con diez días por delante y sin gastos hoy. Solo cuentan los dos primeros sobres.</sub>
</p>

Tienes S/ 1,000 y faltan diez días para cobrar. Apartas S/ 500 para necesidades, S/ 300 para gustos y S/ 200 para ahorro. Quedan S/ 800 para diez días, o **S/ 80 para hoy**. Si gastas S/ 18 en el almuerzo, te quedan **S/ 62**. Los S/ 200 de ahorro siguen intactos.

## Cómo funciona

- Elige qué porcentaje de cada ingreso va a cada sobre. El reparto 50/30/20 del ejemplo es una opción.
- Registra un gasto y consulta cuánto te queda para hoy desde la web o el celular. El [cálculo](packages/backend/convex/cycles.ts) incluye hoy entre los días restantes y redondea hacia abajo al céntimo.
- En el celular puedes escribir o dictar «gasté 18 soles en el almuerzo». El teléfono pasa la voz a texto. [Quipu interpreta la frase](packages/backend/convex/interpreter.ts) y espera tu confirmación antes de guardar el movimiento.
- La [búsqueda por significado](packages/backend/convex/embeddings.ts) ayuda a encontrar movimientos. Los saldos y totales se calculan con los montos registrados.

## Desarrollo local

Usa Node.js 24 o posterior y pnpm 12.29.0.

```sh
git clone https://github.com/edzondev/quipu.git
cd quipu
pnpm install --frozen-lockfile
```

1. Configura un entorno de desarrollo de [Convex](https://docs.convex.dev/) para el [backend](packages/backend). El [esquema de variables](packages/backend/convex/convex.config.ts) indica qué valores necesitas para autenticación, correo, Polar, RevenueCat y OpenAI. En local usa `SITE_URL=http://localhost:3000` y `POLAR_SERVER=sandbox`. Guarda los secretos de los servicios en Convex.
2. En `apps/web/.env.local`, asigna la URL `.convex.cloud` del entorno a `VITE_CONVEX_URL` y la URL `.convex.site` a `VITE_CONVEX_SITE_URL`.
3. Para Expo usa las mismas dos URL en `apps/mobile/.env.local` con los nombres `EXPO_PUBLIC_CONVEX_URL` y `EXPO_PUBLIC_CONVEX_SITE_URL`. La [guía móvil](apps/mobile/README.md) explica las pruebas en dispositivos.

```sh
pnpm dev
```

Abre [la web local](http://localhost:3000). Si ya tienes el backend activo, puedes iniciar un solo cliente con `pnpm --filter web dev` o `pnpm --filter mobile dev`.

## Verificaciones

Para compilar en local, exporta `VITE_SITE_URL=http://localhost:3000`, `VITE_CONVEX_URL` y `VITE_CONVEX_SITE_URL` en la terminal. Usa `TURBO_ENV_MODE=loose` en un entorno de desarrollo aislado para que Turbo pase esos valores a Vite. El [plugin de compilación](apps/web/vite.config.ts) lee la URL de Convex directamente del proceso.

```sh
pnpm run lint
pnpm --filter web run generate-routes
pnpm run typecheck
pnpm test
pnpm run build
```

Revisa [AGENTS.md](AGENTS.md) antes de contribuir. Al integrar cambios en `master` se despliega a desarrollo. Las etiquetas de versión despliegan a producción.
