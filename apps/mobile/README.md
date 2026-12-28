# Quipu mobile

Desde la raíz: `pnpm --filter mobile start`, `pnpm --filter mobile ios` o `pnpm --filter mobile android`.

## Variables de entorno

Van en `apps/mobile/.env.local` (no se versiona). Se incrustan al empaquetar, así que hay que reiniciar `start` al cambiarlas:

- `EXPO_PUBLIC_CONVEX_URL`: URL `.convex.cloud` del deployment (queries y mutaciones).
- `EXPO_PUBLIC_CONVEX_SITE_URL`: URL `.convex.site` del mismo deployment (Better Auth).

## Tests e2e

`pnpm --filter mobile run test:e2e` usa el build de EAS de `E2E_ANDROID_BUILD_ID`. Los archivos de `tests/` comprueban los flujos completos, también los errores, y `diseno.e2e.ts` cómo se ve cada pantalla; `--tag` corre solo una parte. Cada test crea su propia cuenta, así que el deployment de Convex de ese build necesita `OTP_DELIVERY=log` (el código sale en `convex logs`) y `OPENAI_API_KEY` (los de Escribir leen frases con la IA).

El build tiene que incluir el código que se prueba: `eas build --platform android --profile e2e`. Una actualización por OTA no sirve, porque cada test borra los datos de la app y con ellos la actualización.
