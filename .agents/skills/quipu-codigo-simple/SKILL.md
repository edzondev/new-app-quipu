---
name: quipu-codigo-simple
description: Usa esta skill para escribir, simplificar o revisar código de Quipu en móvil, web y Convex. Aplica KISS y verifica que cada abstracción tenga un motivo concreto.
---

# Código simple en Quipu

- Aplica KISS. Empieza con lo más simple que funcione. Elimina lo innecesario y evita diseñar para casos futuros.
- Aplica DRY solo en la tercera repetición si las tres cambian por la misma razón. Conserva duplicados que cambien por motivos distintos.
- Tamaño de funciones y componentes:
  - No hay límite fijo de líneas. Un archivo largo que se lee de arriba abajo y hace una sola cosa está bien.
  - Separa una función o componente solo si se cumple al menos una:
    1. Hace una segunda cosa que tiene nombre propio (en el diseño o en el negocio).
    2. Tiene su propio estado o sus propios efectos.
    3. Se usa en dos o más lugares.
    4. Se puede probar sola y ese test tiene valor.
  - No separes solo para bajar líneas. No crees componentes de 5-10 líneas que se usan una vez y solo pasan props.
  - Señal de alerta (no regla): una función de más de ~60 líneas o un componente de más de ~200. Al llegar ahí, revisa los 4 criterios; si ninguno aplica, déjalo como está.
  - Peor que un componente grande: un componente que pasa props por 3 niveles o 15 archivos para una sola pantalla.
- Usa tipos estrictos, sin `any` ni `as`. Valida con Zod solo al recibir entradas de usuario, webhooks o argumentos de Convex.
- Usa `try/catch` solo en el borde. Muestra los errores en línea y en ámbar, nunca en rojo ni con toasts.
- En móvil usa solo `className` de Uniwind con tokens de `src/global.css`. Elige clases completas y estáticas. Evita `StyleSheet`, colores hexadecimales y cadenas construidas dinámicamente.
- MVP: separa las interrupciones de los datos.
  - **Interrupciones:** tocar dos veces, cerrar la hoja mientras dicta, editar mientras guarda, salir antes de que termine. No programes contra ellas: si el usuario interrumpe, repite la acción. Basta con `useOneAtATime` y el botón de guardar desactivado mientras guarda. Los contadores de intentos, las esperas de eventos atrasados, los bloqueos de navegación y los `disabled` propagados por varios componentes son código de más.
  - **Datos:** un monto mal leído, un movimiento guardado dos veces o lo que dice la pantalla distinto de lo que se guarda. Protégelos siempre, aunque el usuario siga el camino normal: guardar, ver un error y corregir. El servidor no sabe si un movimiento es repetido.
  - Antes de quitar una protección, pregunta: si falta, ¿el usuario solo repite la acción o quedan datos incorrectos? Si quedan datos incorrectos, no la quites.
- Deja la memoización a React Compiler. Usa `useMemo`, `useCallback` o `memo` manualmente solo si demuestras un bailout.
