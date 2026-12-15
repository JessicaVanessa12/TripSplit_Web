# Plan de sprints de TripSplit

El plan está organizado por dependencias y bloques de trabajo, no por fechas. Los estados describen la implementación local integrada que se revisó; no sustituyen el estado de GitHub Projects. Las tareas de Jessica se muestran como dependencias o trabajo relacionado, no como trabajo asignado a Danna.

## Sprint 1 — Base, responsabilidades y documentación

**Meta:** conservar las funciones base, corregir la separación de responsabilidades y dejar documentado el producto.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| HU-01 a HU-06: autenticación y gestión básica de viajes | Jessica y Danna según HU | Ninguna | Implementadas; la verificación final de seguridad y entrega sigue en la lista de cierre. |
| D7: requisitos, casos de uso, historias y plan de sprints | Danna | Ninguna | Documentos creados y estados sincronizados aquí; falta revisión cruzada. |
| J2: guardas y separación de middlewares, controladores y data sources | Jessica | Ninguna | Implementado; los controladores delegan al servicio y los data sources validan/mapear filas con las guardas compartidas. |
| D1: validación y refactor de actividades y equipaje | Danna | J2 y guardas compartidas | Implementado; incluye validaciones, eliminación del mapeo duplicado de actividades y ajustes de formato de moneda. |
| J0: cambios de esquema y contrato compartido | Jessica | Ninguna | Implementado; el esquema contempla los campos finales de actividades y equipaje. |

**Criterio de salida:** base compartida y documentación inicial integradas. La revisión cruzada de los documentos sigue pendiente.

## Sprint 2 — Estructura de páginas y APIs

**Meta:** completar las APIs detalladas y dejar lista la estructura de páginas separadas.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| J1: cabecera compartida y páginas por sección | Jessica | J0 | Implementado; las páginas del viaje comparten navegación y reciben el id mediante `?id=`. |
| D2: API detallada de actividades y pruebas | Danna | J0; alinear tipos y validaciones compartidos | Implementado; incluye categoría, hora de fin, costo estimado, responsable y validaciones. |
| D4: API detallada de equipaje y pruebas | Danna | J0 | Implementado; incluye tipo, categoría, prioridad, edición, resumen y asignación automática de artículos personales. |
| J3 API: presupuesto y aviso al registrar gastos | Jessica | J1 para la experiencia completa | Implementado: incluye cuota y gasto promedio por participante, estado normal/alerta/excedido y aviso desde el 80%. Si no hay participantes, las cuotas son `null`. |
| J4 API: código de viaje | Jessica | J1 | Implementado con el contrato acordado: `{ codigo_invitacion }` crea una solicitud pendiente que el organizador acepta o rechaza; el organizador también puede rotar el código. |

**Criterio de salida:** las APIs de actividades y equipaje tienen validación, autorización y pruebas de éxito y error. El contrato de invitación usa aprobación del organizador y está reflejado en la API, la interfaz y las pruebas.

## Sprint 3 — Pantallas finales

**Meta:** separar las secciones y completar las experiencias de itinerario, equipaje y dinero.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| D3: `actividades.html` y `activities-page.js` | Danna | J1 y D2 | Implementado; página independiente conectada a la API detallada, con actividades agrupadas por día y operaciones de edición/eliminación. |
| D5: `equipaje.html` y `equipaje-page.js` | Danna | J1 y D4 | Implementado; página independiente con progreso, filtros y listas compartidas/personales conectadas a la API. |
| J3 UI: balances, pagos y presupuesto | Jessica | J1 y API de presupuesto | Implementado: la página de presupuesto muestra cuota, gasto por persona y aviso según el estado del presupuesto. |
| J4 UI: unirse con código y administrar el código | Jessica | J1 y API de invitaciones | Implementado: la interfaz envía `codigo_invitacion`, informa que la solicitud queda pendiente y permite al organizador aceptar/rechazar solicitudes y rotar el código. |

**Criterio de salida:** las páginas independientes funcionan con `?id=`, muestran mensajes seguros y tienen estilos adaptables. Falta la comprobación responsive automatizada y la comparación visual contra el diseño Stitch, que debe hacerse con el PDF disponible.

## Sprint 4 — E2E, entrega reproducible y cierre

**Meta:** validar los flujos completos y preparar el proyecto para una instalación limpia.

| Tarea | Responsable | Dependencia | Estado observado |
| --- | --- | --- | --- |
| J5: Playwright, CI y Docker | Jessica | En paralelo donde no requiera pantallas; Playwright antes de D6 | Implementados Playwright, el workflow de CI y la construcción de la imagen Docker. No hay despliegue automático configurado. |
| D6: pruebas E2E de viaje, actividad, gasto y equipaje | Danna | J5, D3 y D5 | Implementado: el flujo E2E cubre creación/navegación del viaje, actividades, equipaje, registro de gasto y alerta/valores del presupuesto. |
| Pruebas y cobertura | Ambas | APIs y pantallas integradas | Jest aplica un umbral global de 90% en sentencias, ramas, funciones y líneas; la suite medida supera las cuatro métricas (detalle en `docs/release.md`). |
| J6: seguridad, arquitectura, README y release | Jessica | Resto de tareas | La lista de release registra verificaciones y pendientes de publicación; el despliegue público queda fuera de esta entrega. |
| Revisión cruzada, pruebas desde clon limpio y defensa | Ambas | Funcionalidad integrada | Pendiente de confirmación por el equipo. |

**Criterio de salida:** pruebas de servidor y E2E verdes en CI, instalación reproducible, configuración segura, documentación coherente con el código y entrega revisada por ambas. El umbral de cobertura del 90% ya se cumple; la publicación manual y las comprobaciones desde una instalación limpia quedan pendientes, y el despliegue público no forma parte de esta entrega.

## Riesgos y acuerdos pendientes

- D2 y D4, que dependían de J0, están implementados; Danna no modifica `schema.sql`.
- D3 y D5, que dependían de J1 y sus APIs, están implementados.
- D6 debe usar una base aislada; no conectar Playwright a una base con datos reales.
- `POST /api/viajes/unirse` solo acepta `{ codigo_invitacion }` y crea una solicitud pendiente; no debe confundirse con agregar por correo, que es inmediato.
- El umbral de cobertura de 90% está configurado y cumplido; los números y estados de issues deben cotejarse en GitHub Projects por las autoras.
