---
name: quipu-codigo-simple
description: Usa esta skill para escribir, simplificar o revisar código de Quipu en móvil, web y Convex. Aplica KISS y verifica que cada abstracción tenga un motivo concreto.
---

# Código simple en Quipu

- Aplica KISS. Empieza con lo más simple que funcione. Elimina lo innecesario y evita diseñar para casos futuros.
- Aplica DRY solo en la tercera repetición si las tres cambian por la misma razón. Conserva duplicados que cambien por motivos distintos.
- Procura que cada función tenga unas 30 líneas y una responsabilidad clara.
- Mantén cada componente por debajo de 100 líneas y con un máximo de tres niveles de JSX. Separa responsabilidades para evitar God Components. Justifica cualquier excepción en el PR.
- Usa tipos estrictos, sin `any` ni `as`. Valida con Zod solo al recibir entradas de usuario, webhooks o argumentos de Convex.
- Usa `try/catch` solo en el borde. Muestra los errores en línea y en ámbar, nunca en rojo ni con toasts.
- En móvil usa solo `className` de Uniwind con tokens de `src/global.css`. Elige clases completas y estáticas. Evita `StyleSheet`, colores hexadecimales y cadenas construidas dinámicamente.
- Deja la memoización a React Compiler. Usa `useMemo`, `useCallback` o `memo` manualmente solo si demuestras un bailout.
