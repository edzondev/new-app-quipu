# Lo que falta de la auditoría móvil

Estado al 28 de diciembre de 2026, con `master` en `2e46762`. De 16 hallazgos hay 11 corregidos, 1 revertido (11), 2 descartados (8 y 10) y 2 que quedaron a medias (4 y 13). El 13 ya se terminó en esta rama y el 4 se cerró sin hacer el resto.

**Los puntos 4 y 13 no son errores.** La app muestra datos correctos en los dos. La auditoría también anotó mejoras de velocidad, y estas son dos: la parte importante ya estaba en `master` y solo faltaba un resto pequeño.

## Reglas

- No se escribe código hasta que Edzon apruebe el punto.
- Solo se tocan los archivos listados en el punto. Si hace falta otro, se para y se pregunta.
- Al terminar se compara el cambio con este plan y se informa solo de desviaciones y pendientes.

## 1. Código

### Punto 4: esperar menos al abrir

- **Qué es un ciclo abierto:** el periodo entre un pago y el siguiente. Cuando termina, el servidor lo cierra y crea el nuevo (`cycles.ensureOpen`).
- **Ya hecho (PR 192):** la app pide la sesión una sola vez y el perfil sale antes.
- **Qué pasa hoy:** Inicio, Movimientos, Ahorros y Ajustes preguntan «¿está abierto el ciclo?» y esperan la respuesta antes de pedir sus números. Casi siempre ya está abierto: solo hay que crear uno el día en que cambia.
- **Qué falta:** que `myProfile` diga en qué fecha termina el ciclo. Si aún no terminó, la pantalla pide sus números sin esperar. `ensureOpen` se sigue llamando igual.
- **Qué se gana:** unos 0.15 s al abrir y en la primera visita a cada pantalla (simulado, no medido en un teléfono).
- **Qué cuesta:** `myProfile` devuelve un valor más, sin cambiar tablas. A cambio, el servidor lo recalcula cada vez que cambia el ciclo, por ejemplo con cada gasto.

| Archivo                                         | Cambio                                                    |
| ----------------------------------------------- | --------------------------------------------------------- |
| `packages/backend/convex/profiles.ts`           | `myProfile` devuelve la fecha de fin del último ciclo     |
| `packages/backend/convex/cycles.ts`             | Función que lee ese último ciclo                          |
| `packages/backend/__tests__/onboarding.test.ts` | Dos pruebas comparan la respuesta completa de `myProfile` |
| `apps/mobile/src/lib/use-open-cycle.ts`         | No esperar si el ciclo no ha terminado                    |

**Se da por hecho cuando** las pruebas cubren un ciclo abierto y uno terminado, y con el terminado la app sigue esperando.

- [x] Cerrado sin hacer: Edzon decidió que 0.15 s no justifican el cambio en el servidor.

### Punto 13: dibujar cada movimiento una sola vez

- **Ya hecho (PR 192):** tocar un movimiento ya no redibuja toda la lista. Era el problema principal.
- **Qué pasa hoy:** cada fila se dibuja, mide su ancho y se dibuja otra vez. El ancho se usa para el gesto de deslizar y eliminar.
- **Qué falta:** calcular el ancho a partir del de la pantalla, en vez de medirlo en cada fila.
- **Qué se gana:** menos trabajo al abrir Movimientos y al bajar por la lista. No está medido en un teléfono.

| Archivo                                                   | Cambio                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `apps/mobile/src/features/movements/movements-screen.tsx` | `SwipeRow` usa `useWindowDimensions()` en vez de `onLayout` |

**Se da por hecho cuando** deslizar para eliminar se ve y funciona igual.

- [x] Aprobado
- [x] Hecho en el código. Falta probar el gesto en un teléfono (sección 3).

### Fuentes sin uso

La app instala dos fuentes IBM Plex Mono (272 KB) que ninguna pantalla usa.

| Archivo en `apps/mobile/assets/fonts/`                                  | Cambio |
| ----------------------------------------------------------------------- | ------ |
| `IBMPlexMono400.ttf`, `IBMPlexMono600.ttf`, `ibm-plex-mono-LICENSE.txt` | Borrar |

- [x] Aprobado
- [x] Hecho

## 2. Decisiones de Edzon

La auditoría encontró los dos primeros casos y los dejó a la espera de una decisión. Solo se corrigió el segundo.

- [x] **La voz pisa lo escrito.** Se deja como está: si la persona interrumpe, corrige los montos o vuelve a dictar.
- [x] **«Cancelar» no cancelaba.** Hecho: «Cancelar» no aparece mientras se borra la cuenta o una meta (`settings-screen.tsx`, `goal-sheet.tsx`).
- [x] **«Widget y atajos».** Hecho: se quitó la prueba, porque la app no tiene esos atajos.

## 3. Comprobaciones pendientes

- [ ] **Correr la suite e2e completa**, reescrita como flujos de principio a fin con sus errores, en Expo Simulators, con la build `e2e` del 28 de diciembre (`e5a743ed-03a9-41d1-a6ff-aa7d64345aaa`). Los minutos gratis se renuevan el 1 de enero de 2027 (UTC).
- [ ] **Probar en un teléfono** con una build nueva, porque el PR 194 cambió la parte nativa:
  - Deslizar un movimiento a la izquierda pide eliminarlo, y el fondo ámbar cubre toda la fila.
  - Al borrar una meta o la cuenta, «Cancelar» desaparece y la hoja se ve bien.
  - Los títulos «Ajustes» y «Quipu Plus» no salen cortados.
  - La app cambia con el tema del teléfono.
  - Tras quitar el modo avión, un gasto se guarda en pocos segundos.
  - «Hoy» muestra como máximo 3 movimientos.
  - Sin permiso de notificaciones, «Avisos del banco» no dice «Activo».
  - Cerrar la hoja de voz mientras se prepara no enciende el micrófono.
- [ ] **Crear el tag `v*`**, solo después de lo anterior. Lo hace Edzon.

## Orden propuesto

1. Decisiones de la sección 2.
2. Una sola build y las comprobaciones de la sección 3.

## Fuera del plan

- **8:** un aviso del banco se pierde si se toca y se cierra sin guardar. Descartado por Edzon.
- **11:** si se sale de la app justo mientras abre, «Desbloquear» puede no responder. Se corrigió en el PR 193 y Edzon decidió quitarlo: es raro y no se confirmó en un teléfono.
- **10:** los saldos se ven en la vista de apps recientes. Descartado por Edzon.
