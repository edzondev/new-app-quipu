---
name: quipu-verificar
description: Usa esta skill antes de dar por terminada cualquier tarea de Quipu y antes de abrir o actualizar un PR. Obliga a buscar los fallos uno mismo con pruebas de casos del dominio, contratos del backend, entradas a cada pantalla y regresiones contra la rama base, en lugar de esperar a que los encuentre la revisión.
---

# Verificar antes de entregar

Lint, tipos y build en verde no prueban que la tarea funcione. Antes de entregar, haz tú la revisión que haría otra persona. Si encuentras un fallo, corrígelo y agrega su prueba en el mismo PR.

## 1. Pruebas del dominio, no solo las del prompt

Los casos del prompt son el mínimo. Por cada función pura (intérprete, parsers, reglas de fechas, montos), escribe primero la tabla de casos y luego el código. Debe incluir:

- **Unidades y subunidades:** soles y céntimos. «50 céntimos» es S/ 0.50, no S/ 50.
- **Formatos sin parte entera, con coma y con punto:** «.50», «,5», «1.500,50».
- **Combinaciones que un separador podría partir:** «1 sol y 50 céntimos» es un solo monto.
- **El contracaso de cada regla:** «2 soles y 50 de pan» sigue siendo dos movimientos. Si aceptas «.50» o «,5» como decimal, prueba también «taxi,5 de pan», donde la coma es una pausa.
- **Números con multiplicador:** «1,5 mil» y «2.5 millones» son un solo monto.
- **La prueba confirma lo correcto:** antes de escribir el valor esperado, decide qué querría el usuario. Una prueba que fija una lectura equivocada es peor que ninguna.
- **Bordes:** cero, vacío, solo espacios y montos muy grandes.
- **Palabras que chocan con el lenguaje,** como claves de objeto: «constructor».

Pregunta por cada regla: ¿qué frase real de un usuario peruano la rompe?

## 2. Contratos del backend

Por cada mutación que llama la interfaz:

- Lee todos sus argumentos opcionales y qué hace el servidor cuando faltan.
- Si un valor por defecto depende de la fecha o del estado (por ejemplo, el ingreso en los últimos días del ciclo), confirma que lo que dice la pantalla coincide con lo que se guarda. Si no coincide, es un fallo: pregunta qué debe pasar.
- Si es lógica del backend, escribe una prueba con `convex-test` para la fecha o el estado límite.

## 3. Entradas a cada pantalla

Por cada ruta nueva, lista cómo se llega a ella: pestaña, `push` o enlace directo (`quipu://...`). Comprueba que no dependa de algo que solo hace otra pantalla, como `ensureOpen`, y que «Cerrar» funcione sin historial.

## 4. Repetir tras un error

Por cada flujo de guardado, prueba el camino «guarda, falla una parte, el usuario corrige y vuelve a guardar». Nada de lo ya guardado puede guardarse otra vez.

## 5. Regresiones contra la rama base

Ejecuta `git diff origin/master --stat` y revisa cada archivo borrado o vaciado. Si se pierde una función que existía (por ejemplo, cerrar sesión), no la quites en silencio: consérvala o pregunta.

## 6. Antes del PR

- Repasa los pasos 1 a 5 sobre tu diff y anota en el PR qué revisaste.
- No agregues código para cubrir interacciones del usuario a mitad de una acción. Ver `quipu-codigo-simple`.
