# Contrato de la API de TripSplit

Este documento dice qué rutas tiene el servidor, qué hay que mandarle y qué responde. Es lo que usan el cliente (Danna) y el servidor (Jessica) para trabajar al mismo tiempo sin pisarse.

Si una ruta necesita cambiar, se avisa a la otra persona antes y se actualiza este archivo en el mismo Pull Request.

## Reglas generales

- Todas las rutas empiezan con `/api` y mandan y reciben JSON.
- Todas, excepto registro y login, piden sesión con el encabezado `Authorization: Bearer <token>`.
- Los montos son números con máximo 2 decimales. Las fechas llevan formato `AAAA-MM-DD` y las horas `HH:MM`.
- Los ids van en la dirección y deben ser enteros positivos.
- Las rutas de `/api/viajes/:id/...` piden que el usuario participe en el viaje. Los permisos especiales se indican en cada ruta.

### Errores

Todos los errores responden con este formato, siempre con un mensaje en español que cualquier persona entienda:

```json
{ "error": "Revisa los datos que escribiste.", "detalles": ["Correo inválido."] }
```

`detalles` solo aparece cuando hay varias cosas que corregir.

| Código | Cuándo pasa |
| --- | --- |
| 400 | Datos mal escritos o ids inválidos |
| 401 | No hay sesión, el token es inválido o expiró, o el correo o la contraseña son incorrectos |
| 403 | El usuario no participa en el viaje o no es organizador cuando hace falta |
| 404 | El viaje o el elemento no existe |
| 409 | Ya existe (por ejemplo, correo repetido o participante repetido) |
| 413 | Lo que se envió es demasiado grande |
| 429 | Demasiados intentos de login o registro |
| 500 | Error del servidor. Nunca incluye detalles técnicos |

## Autenticación y viajes

### Autenticación

| Método y ruta | Cuerpo | Respuesta |
| --- | --- | --- |
| `POST /api/auth/registro` | `{ nombre, correo, contrasena }` | 201 `{ usuario: { id, nombre, correo }, token }` |
| `POST /api/auth/login` | `{ correo, contrasena }` | 200 `{ usuario: { id, nombre, correo }, token }` |

La contraseña lleva de 8 a 72 caracteres, con letras y números.

### Viajes

| Método y ruta | Quién | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| `POST /api/viajes` | Con sesión | `{ nombre, destino, fecha_inicio, fecha_fin, presupuesto_total }` | 201 con el viaje, su `organizador_id` y su `codigo_invitacion` |
| `GET /api/viajes` | Con sesión | | 200 lista de `{ id, nombre, destino, fecha_inicio, fecha_fin, presupuesto_total, rol }` |
| `GET /api/viajes/:id` | Participante | | 200 `{ id, nombre, destino, fecha_inicio, fecha_fin, presupuesto_total, organizador_id, codigo_invitacion, rol, participantes: [{ id, nombre, correo, rol }] }` |
| `POST /api/viajes/:id/participantes` | Organizador | `{ correo }` | 201 `{ id, nombre, correo, rol: "participante" }` |
| `DELETE /api/viajes/:id/participantes/:usuarioId` | Organizador | | 204 |
| `PUT /api/viajes/:id` | Organizador | `{ nombre, destino, fecha_inicio, fecha_fin, presupuesto_total }` | 200 con el viaje actualizado; no cambia el organizador ni el código de invitación |
| `DELETE /api/viajes/:id` | Organizador | | 204. También se borran sus actividades, gastos, pagos y equipaje |
| `POST /api/viajes/unirse` | Con sesión | `{ codigo_invitacion }` | 201 `{ id, viaje_id, estado: "pendiente" }` |
| `GET /api/viajes/:id/solicitudes-union` | Organizador | | 200 lista de `{ id, usuario_id, nombre, correo }` pendientes |
| `POST /api/viajes/:id/solicitudes-union/:solicitudId/aceptar` | Organizador | | 200 `{ id, nombre, correo, rol: "participante" }` |
| `DELETE /api/viajes/:id/solicitudes-union/:solicitudId` | Organizador | | 204 |
| `POST /api/viajes/:id/codigo-invitacion/rotar` | Organizador | | 200 `{ codigo_invitacion }` |

La confirmación antes de eliminar se pide en la pantalla (cliente), no en el servidor.

`rol` es `organizador` o `participante`.
El código de invitación contiene 8 caracteres hexadecimales; al enviarlo se aceptan minúsculas o mayúsculas. Al rechazar una solicitud se elimina y la persona puede volver a solicitar acceso más tarde. Agregar por correo sigue siendo inmediato y elimina cualquier solicitud pendiente de esa persona.
La unión con código conserva la aprobación del organizador: `POST /api/viajes/unirse` recibe `{ codigo_invitacion }` y crea una solicitud pendiente; no agrega inmediatamente a la persona al viaje. El campo `{ codigo }` no es un alias válido. Al rotar el código, el anterior deja de aceptar nuevas solicitudes; las solicitudes ya creadas se conservan. Agregar por correo desde la administración del viaje es un flujo distinto e inmediato.

## Actividades, gastos, saldos, pagos, equipaje y presupuesto

### Campos añadidos al esquema (J0)

La tabla `actividades` incorpora `categoria` (texto, por defecto `general`), `hora_fin` (hora opcional), `costo_estimado` (monto opcional no negativo) y `responsable_id` (id de usuario opcional; se pone en `NULL` si se elimina ese usuario). `items_equipaje` incorpora `tipo` (por defecto `compartido`) y `categoria` (texto, por defecto `general`), además de `prioridad` (`baja`, `media` o `alta`, por defecto `media`). Los valores por defecto mantienen compatibles las escrituras existentes.

Las rutas de actividades y equipaje exponen estos campos como se detalla a continuación.

### HU-07, HU-08 y HU-09: actividades del itinerario (Danna)

Una actividad es `{ id, titulo, descripcion, lugar, categoria, fecha, hora, hora_fin, costo_estimado, responsable, creado_por }`. `responsable` es `{ id, nombre }` o `null`.

| Método y ruta | Quién | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| `GET /api/viajes/:id/actividades` | Participante | | 200 lista ordenada por `fecha` y luego `hora`. Agrupar por día es trabajo de la pantalla |
| `POST /api/viajes/:id/actividades` | Participante | `{ titulo, descripcion?, lugar?, categoria?, fecha, hora, hora_fin?, costo_estimado?, responsable_id? }` | 201 con la actividad |
| `PUT /api/viajes/:id/actividades/:actividadId` | Participante | Los mismos campos | 200 con la actividad actualizada |
| `DELETE /api/viajes/:id/actividades/:actividadId` | Participante | | 204 |

Reglas:
- `titulo` es obligatorio; `categoria` acepta texto de hasta 40 caracteres y por defecto es `general`.
- La fecha debe estar dentro de las fechas del viaje. `hora` y `hora_fin` usan `HH:MM`; si hay hora de fin, debe ser posterior a la de inicio.
- `costo_estimado` es opcional, no negativo y con máximo dos decimales.
- `responsable_id` es opcional y, si se indica, debe pertenecer a un participante del viaje. La respuesta incluye su id y nombre.

### HU-10: gastos (Jessica)

Un gasto es:

```json
{
  "id": 7,
  "descripcion": "Cena en Pontocho",
  "monto": 184.00,
  "categoria": "comida",
  "fecha": "2026-10-13",
  "pagado_por": { "id": 1, "nombre": "Sofía Morales" },
  "partes": [
    { "usuario_id": 1, "nombre": "Sofía Morales", "monto": 61.34 },
    { "usuario_id": 2, "nombre": "Mateo Ruiz", "monto": 61.33 },
    { "usuario_id": 3, "nombre": "Lucas Díaz", "monto": 61.33 }
  ]
}
```

| Método y ruta | Quién | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| `GET /api/viajes/:id/gastos` | Participante | | 200 lista de gastos, del más reciente al más antiguo |
| `POST /api/viajes/:id/gastos` | Participante | `{ descripcion, monto, categoria, fecha, pagado_por, participantes: [ids] }` | 201 con el gasto, el resumen actualizado de `presupuesto` y `alerta_presupuesto` (`null` o un mensaje) |
| `DELETE /api/viajes/:id/gastos/:gastoId` | Quien lo pagó o el organizador | | 204 |

Reglas:
- `monto` mayor a 0. `categoria` es `hospedaje`, `transporte`, `comida` u `otros`.
- `participantes` tiene al menos una persona y todas participan en el viaje. `pagado_por` también.
- El servidor reparte el monto en partes iguales, trabajando en centavos. El residuo se le suma a la primera persona de la lista, así la suma de las partes siempre es exactamente el monto.

### HU-11: saldos (Jessica)

`GET /api/viajes/:id/saldos` (participante) responde 200:

```json
{
  "saldos": [
    { "usuario_id": 1, "nombre": "Sofía Morales", "pagado": 184.00, "debe": 61.34, "neto": 122.66 },
    { "usuario_id": 2, "nombre": "Mateo Ruiz", "pagado": 0, "debe": 61.33, "neto": -61.33 }
  ],
  "transferencias": [
    { "de": { "id": 2, "nombre": "Mateo Ruiz" }, "a": { "id": 1, "nombre": "Sofía Morales" }, "monto": 61.33 }
  ]
}
```

Reglas:
- `neto` = `pagado` menos `debe`, ajustado con los pagos de liquidación ya registrados. Si es positivo, le deben dinero. Si es negativo, debe.
- La suma de todos los `neto` es 0.
- `transferencias` es la lista mínima de pagos para dejar todo en cero.

### HU-12: pagos de liquidación (Jessica)

| Método y ruta | Quién | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| `POST /api/viajes/:id/pagos` | Participante | `{ a_usuario_id, monto }` | 201 `{ id, de_usuario_id, a_usuario_id, monto, fecha }` |

Quien paga es siempre el usuario que tiene la sesión. Se rechaza con 400 si el pago es a uno mismo, si el monto es mayor a lo que se debe o si la otra persona no participa en el viaje. Al registrarlo, los saldos se recalculan solos.

### HU-13: equipaje (Danna)

Un ítem es `{ id, nombre, tipo, categoria, prioridad, listo, asignado_a, creado_por }`, donde `asignado_a` es `{ id, nombre }` o `null`.

| Método y ruta | Quién | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| `GET /api/viajes/:id/equipaje` | Participante | | 200 lista de ítems |
| `GET /api/viajes/:id/equipaje/resumen` | Participante | | 200 `{ total, listos, pendientes, porcentaje }` |
| `POST /api/viajes/:id/equipaje` | Participante | `{ nombre, tipo?, categoria?, prioridad?, asignado_a? }` | 201 con el ítem |
| `PUT /api/viajes/:id/equipaje/:itemId` | Participante | Los mismos campos | 200 con el ítem actualizado; conserva `listo` |
| `PATCH /api/viajes/:id/equipaje/:itemId` | Participante | `{ listo: true }` o `{ listo: false }` | 200 con el ítem |
| `DELETE /api/viajes/:id/equipaje/:itemId` | Participante | | 204 |

`tipo` es `personal` o `compartido` (por defecto `compartido`); `categoria` acepta texto de hasta 40 caracteres (por defecto `general`); `prioridad` es `baja`, `media` o `alta` (por defecto `media`). `asignado_a`, si se indica, debe ser participante del viaje. Un artículo personal sin asignación explícita se asigna a quien lo crea; al editarlo como personal sin indicar asignación, conserva como responsable a su creador. Un artículo compartido sin asignación queda sin asignar.

El resumen cuenta los artículos listos y pendientes. `porcentaje` es el porcentaje de artículos listos, redondeado a un decimal; en un viaje sin artículos vale `0`. El estado se guarda en la base de datos, por eso se conserva al recargar la página.

### HU-14: presupuesto (Jessica, la pantalla es de Danna)

`GET /api/viajes/:id/presupuesto` (participante) responde 200:

```json
{
  "total": 3200.00,
  "gastado": 2410.50,
  "restante": 789.50,
  "porcentaje": 75.3,
  "excedido": false,
  "cantidad_participantes": 2,
  "cuota_por_persona": 1600.00,
  "gastado_por_persona": 1205.25,
  "estado": "normal",
  "por_categoria": [
    { "categoria": "hospedaje", "total": 950.00 },
    { "categoria": "transporte", "total": 820.00 },
    { "categoria": "comida", "total": 440.50 },
    { "categoria": "otros", "total": 200.00 }
  ]
}
```

`porcentaje` va redondeado a un decimal. `cuota_por_persona` es el presupuesto total dividido entre participantes y `gastado_por_persona` es el gasto promedio por participante, ambos redondeados a centavos. Si no hay participantes, ambos valores son `null`; con una persona, los valores corresponden al total. `estado` es `normal` por debajo del 80%, `alerta` desde el 80% y `excedido` cuando `gastado` supera a `total`. Si el presupuesto total es cero, no hay gastos equivale a `normal` y cualquier gasto equivale a `excedido`.

Al registrar un gasto, la respuesta incluye ese mismo resumen actualizado. `alerta_presupuesto` contiene un aviso a partir del 80% o si se excede el presupuesto; el gasto no se rechaza por excederlo.
