# App móvil (Expo)

SDK: versión de `expo` en `package.json` → [documentación del SDK](https://docs.expo.dev/versions/latest/).

- Paquetes: `pnpm expo install`, nunca `pnpm add`
- Rutas solo en `src/app/`; pantallas en `src/features/`
- No edites `android/` ni `ios/` a mano
- Dev client para módulos nativos: `pnpm --filter mobile android`
- Sin dependencias nuevas sin permiso de Edzon
