# Casos de uso de TripSplit

Los casos describen el comportamiento que existe en el código actual y se relacionan con las HU de `../user-stories/user-stories.md`. Las mejoras finales que todavía no están implementadas se marcan como pendientes, no como comportamiento disponible.

## CU-01. Crear cuenta e iniciar sesión

- **Actor:** visitante.
- **Precondición:** la persona no tiene una sesión activa.
- **Flujo principal:** envía nombre, correo y contraseña para registrarse; después inicia sesión con sus credenciales.
- **Alternativas:** datos inválidos producen un error de validación; credenciales incorrectas no inician sesión; demasiados intentos reciben una respuesta de límite.
- **Resultado:** la persona queda autenticada y puede acceder a sus viajes.
- **Historias:** HU-01, HU-02.

## CU-02. Crear y consultar viajes

- **Actor:** usuario autenticado.
- **Precondición:** tiene una sesión válida.
- **Flujo principal:** crea un viaje con datos válidos; consulta su lista y abre el detalle de un viaje del que es participante.
- **Alternativas:** fechas inconsistentes o datos inválidos se rechazan; el detalle de un viaje ajeno no se revela.
- **Resultado:** el viaje queda asociado a su organizador, quien también participa en él.
- **Historias:** HU-03, HU-04.

## CU-03. Administrar un viaje y sus participantes

- **Actor:** organizador.
- **Precondición:** inició sesión y pertenece al viaje como organizador.
- **Flujo principal:** agrega o retira participantes y edita los datos del viaje; puede eliminarlo después de confirmar la acción en la interfaz.
- **Alternativas:** un participante que no es organizador recibe acceso denegado; ids o datos inválidos se rechazan.
- **Resultado:** el viaje y su lista de participantes reflejan los cambios autorizados.
- **Historias:** HU-05, HU-06.

## CU-04. Solicitar acceso a un viaje con código

- **Actor:** usuario autenticado y organizador.
- **Precondición:** la persona que solicita no pertenece al viaje y cuenta con un código válido.
- **Flujo actual:** el usuario envía el código; se crea una solicitud pendiente; el organizador consulta las solicitudes y acepta o rechaza una.
- **Alternativas:** código inválido o inexistente, solicitud duplicada, falta de sesión o usuario no organizador al revisar solicitudes.
- **Resultado actual:** solo una solicitud aceptada convierte al solicitante en participante.
- **Historias relacionadas:** ampliación de invitaciones del proyecto; pendiente de conciliar con la propuesta J4, que cambia `{ codigo_invitacion }` por `{ codigo }` y propone incorporación inmediata.

## CU-05. Administrar actividades del itinerario

- **Actor:** participante.
- **Precondición:** inició sesión y pertenece al viaje.
- **Flujo principal:** crea y consulta actividades; el servidor las ordena por fecha y hora; puede editar o eliminar una actividad del mismo viaje.
- **Alternativas:** título, fecha u hora inválidos se rechazan; una fecha fuera del viaje no se acepta; un elemento de otro viaje no se expone.
- **Resultado actual:** las actividades básicas quedan guardadas y visibles al volver a consultar el viaje.
- **Historias:** HU-07, HU-08, HU-09.
- **Pendiente final:** categorías, hora de fin, costo estimado y responsable; vista separada por días.

## CU-06. Registrar un gasto compartido y consultar saldos

- **Actor:** participante.
- **Precondición:** inició sesión y pertenece al viaje.
- **Flujo principal:** registra descripción, monto, categoría, fecha, quién pagó y quiénes comparten el gasto; después consulta saldos y transferencias sugeridas.
- **Alternativas:** el servidor rechaza importes o categorías inválidos y personas ajenas al viaje; solo quien pagó o el organizador puede eliminar el gasto.
- **Resultado:** el gasto se reparte en centavos y los saldos reflejan la deuda del grupo.
- **Historias:** HU-10, HU-11.

## CU-07. Registrar un pago de liquidación

- **Actor:** participante que debe dinero.
- **Precondición:** pertenece al viaje y tiene una deuda vigente con otro participante.
- **Flujo principal:** registra un pago a la persona acreedora por un monto válido.
- **Alternativas:** se rechaza pagar a sí mismo, superar la deuda o pagar a una persona que no participa.
- **Resultado:** el pago queda registrado y los saldos se recalculan.
- **Historia:** HU-12.

## CU-08. Administrar la lista de equipaje

- **Actor:** participante.
- **Precondición:** inició sesión y pertenece al viaje.
- **Flujo principal:** crea un artículo, opcionalmente lo asigna a un participante, cambia su estado entre listo y pendiente, consulta la lista y puede eliminarlo.
- **Alternativas:** un nombre vacío o una asignación a una persona ajena al viaje se rechaza.
- **Resultado actual:** los artículos y su estado se conservan al consultar de nuevo.
- **Historia:** HU-13.
- **Pendiente final:** artículos personales y compartidos, categorías, prioridad, edición, resumen de progreso y filtros.

## CU-09. Consultar el presupuesto

- **Actor:** participante.
- **Precondición:** inició sesión y pertenece al viaje.
- **Flujo principal:** consulta el presupuesto total, gasto acumulado, restante, porcentaje y distribución por categoría.
- **Resultado actual:** la API entrega el resumen del presupuesto.
- **Historia:** HU-14.
- **Pendiente final:** integrar avisos de presupuesto con el registro de gastos y completar la pantalla separada según el reparto final.

## Controles comunes

1. Las operaciones privadas se rechazan sin sesión.
2. Las operaciones de un viaje comprueban que la persona pertenece a él.
3. Las operaciones de organizador comprueban el rol.
4. Los ids, importes, fechas y demás entradas se validan en el servidor.
5. Los errores visibles no incluyen trazas ni datos técnicos.
