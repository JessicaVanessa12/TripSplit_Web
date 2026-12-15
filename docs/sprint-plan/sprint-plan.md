# Plan de sprints de TripSplit

El plan está organizado por dependencias y bloques de trabajo, no por fechas. El estado se basa en lo que está unido a `develop`; debe actualizarse cuando se integren nuevos PR. Las tareas de Jessica se muestran como dependencias del trabajo de Danna, no como trabajo asignado a Danna.

## Sprint 1 — Base, responsabilidades y documentación

**Meta:** conservar las funciones base, corregir la separación de responsabilidades y dejar documentado el producto.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| HU-01 a HU-06: autenticación y gestión básica de viajes | Jessica y Danna según HU | Ninguna | Implementadas en el alcance actual. |
| D7: requisitos, casos de uso, historias y plan de sprints | Danna | Ninguna | En progreso con estos documentos; falta revisión de Jessica. |
| J2: refactor de middlewares, controladores y data sources compartidos | Jessica | Ninguna | Parcial en `develop`: los controladores ya separan lectura, `await` y respuesta; revisar middleware y validación de data sources. |
| D1: refactor de actividades y equipaje | Danna | J2 y guardas compartidas disponibles | Pendiente en data sources; parte de controladores ya está integrada. |
| J0: cambios de esquema y contrato compartido | Jessica | Ninguna | Pendiente; los campos finales de actividades/equipaje todavía no están en `schema.sql`. |

**Criterio de salida:** D7 revisada, el refactor compartido integrado y las autoras acuerdan el contrato de esquema necesario para empezar D2 y D4.

## Sprint 2 — Estructura de páginas y APIs

**Meta:** completar las APIs detalladas y dejar lista la estructura de páginas separadas.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| J1: cabecera compartida y páginas por sección | Jessica | J0 | Pendiente. |
| D2: API detallada de actividades y pruebas | Danna | J0; alinear tipos y validaciones compartidos | Pendiente. |
| D4: API detallada de equipaje y pruebas | Danna | J0 | Pendiente. |
| J3 API: presupuesto, cuota y aviso al registrar gastos | Jessica | J1 para la experiencia completa | Pendiente según el contrato final. |
| J4 API: código de viaje | Jessica | J1 | Pendiente; falta resolver la diferencia entre solicitud actual e incorporación inmediata propuesta. |

**Criterio de salida:** APIs con validación, autorización y pruebas de éxito y error; contratos documentados y compatibles entre cliente y servidor.

## Sprint 3 — Pantallas finales

**Meta:** separar las secciones y completar las experiencias de itinerario, equipaje y dinero.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| D3: `actividades.html` y `actividades-page.js` | Danna | J1 y D2 | Pendiente. |
| D5: `equipaje.html` y `equipaje-page.js` | Danna | J1 y D4 | Pendiente. |
| J3 UI: balances, pagos y presupuesto | Jessica | J1 y API de presupuesto | Pendiente según el reparto final. |
| J4 UI: unirse con código y administrar el código | Jessica | J1 y API de invitaciones acordada | Pendiente. |

**Criterio de salida:** cada página funciona al abrirla directamente con `?id=`, conserva los ids existentes que usan las pruebas, muestra mensajes seguros y se adapta a móvil.

## Sprint 4 — E2E, entrega reproducible y cierre

**Meta:** validar los flujos completos y preparar el proyecto para una instalación limpia.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| J5: Playwright base, CI/CD, Docker y despliegue | Jessica | En paralelo donde no requiera pantallas; Playwright antes de D6 | Pendiente en el estado observado. |
| D6: pruebas E2E de viaje, actividad, gasto y equipaje | Danna | J5, D3 y D5 | Pendiente. |
| Pruebas y cobertura | Ambas | APIs y pantallas integradas | Pendiente completar y confirmar el umbral final de 90%. |
| J6: seguridad, arquitectura, README y release | Jessica | Resto de tareas | Pendiente. |
| Revisión cruzada, pruebas desde clon limpio y defensa | Ambas | Funcionalidad integrada | Pendiente. |

**Criterio de salida:** pruebas de servidor y E2E verdes en CI, instalación reproducible, configuración segura, documentación coherente con el código y entrega revisada por ambas.

## Riesgos y acuerdos que bloquean trabajo

- D2 y D4 dependen de que J0 integre el esquema. Danna no modifica `schema.sql`.
- D3 y D5 dependen de J1, además de sus respectivas APIs.
- D6 no debe conectarse a una base con datos reales; requiere configuración de pruebas.
- El contrato actual de `POST /api/viajes/unirse` recibe `{ codigo_invitacion }` y crea una solicitud pendiente. La propuesta J4 recibe `{ codigo }` y propone unión inmediata. Jessica debe confirmar la regla antes de actualizar la API o las pantallas.
- Los números y estados de issues deben cotejarse en GitHub Projects por las autoras; este documento no inventa ids ni reemplaza el tablero.
