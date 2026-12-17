## Webhook de Polar (`/polar/events`)

- Firma mala: 403 y no se guarda nada.
- Evento ilegible (JSON roto, campos que no cuadran, `modified_at` que no es fecha, o un cliente cuyo `externalId` y `metadata.userId` nombran a personas distintas): se registra en el log con el `webhook-id` y el motivo, sin secretos ni datos de la persona, y se responde 202. Un 4xx haría que Polar reintente y, tras varios fallos, desactive el endpoint.
- No hay reintento automático. Para recuperarlo, corrige la causa y reenvía ese evento a mano desde Polar, buscándolo por el `webhook-id` del log.
- Eventos repetidos o fuera de orden no pisan uno más nuevo: `modifiedAt` se guarda en una sola forma ordenable (UTC, seis decimales) y se compara contra lo guardado antes de escribir.
- Límite conocido: una fila guardada antes de esta forma (sin decimales, con milisegundos o con offset) se compara como texto dentro del componente de Polar. Un evento nuevo que caiga en el mismo segundo que esa fila puede ser rechazado por ese guard aunque sea más nuevo. Se resuelve solo cuando la fila se reescribe con la forma nueva.
- Si el cliente ya vinculado a la persona no es el `customerId` del evento, se registra con los dos ids (sin datos de la persona) y el evento sigue igual: el componente conserva el primer vínculo.
