# Requisitos de TripSplit

## Propósito y alcance

TripSplit ayuda a un grupo a organizar un viaje y consultar en un solo lugar sus participantes, itinerario, gastos, saldos, pagos, equipaje y presupuesto. Este documento resume el alcance funcional y las condiciones de calidad que se pueden comprobar en el repositorio.

El estado descrito corresponde al código que está actualmente en `develop`. “Implementada en el alcance actual” no significa que estén terminadas las ampliaciones de la entrega final descritas en el plan de cambios.

## Actores

- **Visitante:** todavía no tiene una sesión iniciada.
- **Usuario registrado:** puede iniciar sesión y consultar sus viajes.
- **Participante:** usuario que pertenece a un viaje; puede usar sus funciones compartidas.
- **Organizador:** participante con permisos para administrar el viaje y a sus integrantes.

## Requisitos funcionales

| Código | Requisito | Historia relacionada |
| --- | --- | --- |
| RF-01 | Registrar una cuenta con nombre, correo y contraseña. | HU-01 |
| RF-02 | Iniciar sesión y recibir una sesión autenticada. | HU-02 |
| RF-03 | Crear un viaje con nombre, destino, fechas y presupuesto. | HU-03 |
| RF-04 | Consultar la lista de viajes propios y el detalle de un viaje al que se pertenece. | HU-04 |
| RF-05 | Permitir que el organizador agregue o retire participantes. | HU-05 |
| RF-06 | Permitir que el organizador edite o elimine su viaje. | HU-06 |
| RF-07 | Crear una actividad del itinerario con título, fecha, hora y datos descriptivos opcionales. | HU-07 |
| RF-08 | Consultar las actividades de un viaje, ordenadas por fecha y hora. | HU-08 |
| RF-09 | Editar o eliminar actividades sin acceder a actividades de otro viaje. | HU-09 |
| RF-10 | Registrar gastos compartidos, elegir quién pagó y repartirlos entre participantes. | HU-10 |
| RF-11 | Consultar saldos individuales y transferencias sugeridas. | HU-11 |
| RF-12 | Registrar un pago de liquidación válido entre participantes. | HU-12 |
| RF-13 | Crear, asignar, marcar como listo y eliminar artículos de equipaje. | HU-13 |
| RF-14 | Consultar presupuesto, gasto, restante, desglose por categoría, cuota y gasto promedio por participante, y estado de uso. | HU-14 |

El estado de las ampliaciones de actividades, equipaje y presupuesto se registra en `../user-stories/user-stories.md` y `../sprint-plan/sprint-plan.md`; las decisiones aún abiertas se mantienen señaladas allí.

## Requisitos no funcionales

- **Seguridad:** las rutas privadas requieren sesión; las rutas de viaje comprueban pertenencia y las acciones reservadas comprueban el rol de organizador.
- **Validación:** el servidor valida los datos recibidos y responde con mensajes claros en español, sin exponer errores técnicos.
- **Base de datos:** las consultas SQL usan parámetros; la contraseña se almacena como hash y los secretos se configuran fuera del repositorio.
- **Privacidad:** un usuario no debe consultar o modificar viajes ni elementos que no le pertenecen.
- **Interfaz:** los textos y errores visibles se presentan en español. Los textos provenientes de datos se insertan como texto, no como HTML.
- **Compatibilidad móvil:** las páginas del viaje deben poder usarse en pantallas pequeñas sin desplazamiento horizontal.
- **Pruebas:** las rutas deben tener pruebas de integración para éxito, entradas inválidas y permisos. Los flujos de navegador previstos deben probarse con Playwright contra datos de prueba, no contra la base real.
- **Reproducibilidad:** la instalación, configuración de MySQL, pruebas y arranque deben poder seguirse desde la documentación del proyecto.

## Reglas de negocio compartidas

- Las fechas se envían como `AAAA-MM-DD`; las horas, como `HH:MM`; los importes admiten hasta dos decimales.
- Una actividad debe estar dentro de las fechas del viaje.
- Los participantes de un gasto, la persona que lo pagó y la persona asignada a un artículo deben pertenecer al viaje correspondiente.
- Los importes se distribuyen en centavos para evitar diferencias por redondeo.
- Un pago de liquidación no puede ser a uno mismo ni superar la deuda vigente.
- Solo el organizador puede administrar el viaje y a sus participantes.

## Decisiones pendientes

- **Invitación con código:** en el código actual `POST /api/viajes/unirse` recibe `{ codigo_invitacion }` y crea una solicitud pendiente; el organizador la acepta o rechaza. La propuesta J4 describe recibir `{ codigo }` y agregar al usuario directamente, con otra respuesta. Jessica debe confirmar cuál contrato se implementará antes de actualizar la documentación de API o construir esa pantalla. Este documento conserva el comportamiento actual y no da por aprobado el cambio.
- **Historias y tablero:** los estados de este documento se comprobaron contra el código de `develop`; no representan el estado en vivo de GitHub Projects. Los enlaces a issues deben confirmarse en el tablero por las autoras, sin inventar números.
