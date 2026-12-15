# Historias de usuario

Este registro refleja la funcionalidad local integrada revisada para la entrega final. La columna de estado distingue lo implementado de los pendientes de cierre. No se asignan números de issue de GitHub sin verificarlos en el tablero.

| HU | Historia | Responsable según el reparto actual | Estado observado |
| --- | --- | --- | --- |
| HU-01 | Como visitante, quiero crear una cuenta para usar TripSplit. | Jessica | Implementada; mantener la revisión de seguridad en el cierre de entrega. |
| HU-02 | Como usuario registrado, quiero iniciar sesión para consultar mis viajes. | Jessica | Implementada; mantener la revisión de seguridad en el cierre de entrega. |
| HU-03 | Como usuario autenticado, quiero crear un viaje con destino, fechas y presupuesto para organizarlo con mi grupo. | Danna | Implementada en el alcance actual. |
| HU-04 | Como participante, quiero ver mis viajes y abrir el detalle de uno para consultar su información. | Danna | Implementada en el alcance actual. |
| HU-05 | Como organizador, quiero agregar o retirar participantes y resolver solicitudes de invitación para controlar quién pertenece al viaje. | Jessica | Implementada: las solicitudes con código quedan pendientes hasta que el organizador las acepta o rechaza; agregar por correo es inmediato. |
| HU-06 | Como organizador, quiero editar o eliminar un viaje para mantenerlo actualizado. | Jessica | Implementada en el alcance actual. |
| HU-07 | Como participante, quiero agregar actividades con fecha y hora para planear el itinerario. | Danna | API detallada D2 y formulario de la página independiente D3 implementados. |
| HU-08 | Como participante, quiero consultar las actividades ordenadas por fecha y hora para seguir el itinerario. | Danna | API ordenada y pantalla independiente con pestañas por día implementadas. |
| HU-09 | Como participante, quiero editar o eliminar actividades del viaje para corregir el itinerario. | Danna | API y pantalla independiente implementadas; las pruebas de servidor cubren CRUD y validaciones. |
| HU-10 | Como participante, quiero registrar un gasto y repartirlo entre quienes participaron para llevar cuentas claras. | Jessica | API, reparto, actualización del presupuesto y avisos desde el 80% implementados; el flujo E2E comprueba el registro y la alerta. |
| HU-11 | Como participante, quiero consultar saldos y transferencias sugeridas para saber quién debe a quién. | Jessica | API y página independiente implementadas; el E2E registra un gasto y comprueba los saldos y transferencias, y verifica aparte el resumen y la alerta del presupuesto. |
| HU-12 | Como participante, quiero registrar un pago de liquidación para actualizar la deuda del grupo. | Jessica | API y formulario en la página de balances implementados; falta cobertura E2E del pago. |
| HU-13 | Como participante, quiero organizar el equipaje del viaje y marcar artículos listos para coordinar al grupo. | Danna | API detallada D4 y página independiente D5 implementadas, incluyendo edición, filtros, progreso y asignación automática de artículos personales. |
| HU-14 | Como participante, quiero consultar el gasto y presupuesto restante para controlar el costo del viaje. | Jessica, según el reparto final de pantallas de dinero | API y pantalla implementadas con cuota y gasto promedio por participante, y estados normal/alerta/excedido (alerta desde el 80%). |

## Criterios de aceptación

### HU-01 — Registro

- Se crea una cuenta cuando nombre, correo y contraseña cumplen las reglas de validación.
- El correo se normaliza y una contraseña inválida no se guarda.
- La respuesta no expone el hash de contraseña.

### HU-02 — Inicio de sesión

- Credenciales válidas permiten iniciar sesión y devuelven los datos públicos del usuario y el token.
- Credenciales inválidas no revelan cuál dato fue incorrecto.
- Se limitan los intentos repetidos.

### HU-03 — Crear viaje

- Una persona autenticada puede crear un viaje con nombre, destino, fechas y presupuesto válidos.
- La fecha final no puede ser anterior a la inicial y el presupuesto no puede ser negativo.
- La persona creadora queda como organizadora y participante.

### HU-04 — Ver viajes

- Una persona autenticada consulta solamente sus viajes.
- Puede consultar el detalle si participa en el viaje.
- Un viaje inexistente devuelve 404 y un viaje ajeno no revela su información.

### HU-05 — Administrar participantes

- El organizador puede agregar y retirar participantes.
- Un usuario que no es organizador recibe 403.
- No se permite agregar dos veces a la misma persona.
- `POST /api/viajes/unirse` recibe `{ codigo_invitacion }` y crea una solicitud pendiente; no agrega a la persona hasta que el organizador la acepte.
- El organizador puede aceptar o rechazar solicitudes y rotar el código. El código anterior deja de aceptar nuevas solicitudes al rotarse; las solicitudes pendientes existentes se conservan.
- Agregar a una persona por correo desde la administración del viaje sigue siendo inmediato y elimina cualquier solicitud pendiente de esa persona.
- `{ codigo }` no es el contrato de este endpoint; una solicitud debe usar `{ codigo_invitacion }`.

### HU-06 — Editar y eliminar viaje

- El organizador puede cambiar los datos del viaje respetando las validaciones.
- El organizador puede eliminar el viaje y sus datos dependientes conforme al esquema.
- Un participante que no organiza recibe 403.

### HU-07 — Crear actividades

- Un participante puede crear una actividad con título, fecha y hora válidos.
- La fecha debe estar dentro de las fechas del viaje.
- La API final valida categoría, hora de fin posterior a la inicial, costo estimado no negativo con hasta dos decimales y responsable participante.

### HU-08 — Consultar itinerario

- Un participante ve solo actividades de su viaje.
- Las actividades aparecen ordenadas por fecha y hora.
- La pantalla final muestra pestañas por día y el resumen solicitado para el día seleccionado.

### HU-09 — Editar o eliminar actividades

- Un participante puede editar o eliminar una actividad existente del mismo viaje.
- Una actividad de otro viaje no se puede consultar, editar ni eliminar usando el id del viaje actual.
- La pantalla independiente mantiene los ids de elementos usados por sus pruebas E2E.

### HU-10 — Registrar gastos

- Un participante registra un gasto con monto, categoría y fecha válidos, pagador y participantes del viaje.
- El reparto se calcula en centavos y la suma de las partes equivale al monto.
- El registro de gasto devuelve el resumen actualizado y un aviso desde el 80% de uso o al exceder el presupuesto, sin bloquear el registro. El flujo E2E verifica el registro y la alerta.

### HU-11 — Consultar saldos

- Un participante consulta el saldo neto y las transferencias sugeridas del viaje.
- La suma de los saldos netos es cero, considerando pagos registrados.
- La pantalla final muestra también el contexto del presupuesto.

### HU-12 — Registrar pagos

- Un participante puede registrar un pago a otro participante hasta el monto de su deuda vigente.
- No puede pagarse a sí mismo ni registrar un monto superior al adeudado.
- Después del pago los saldos se recalculan.

### HU-13 — Equipaje

- Un participante puede crear, consultar, marcar listo/pendiente y eliminar artículos del viaje.
- La asignación solo puede ser a un participante del viaje.
- La API y pantalla finales permiten tipo personal/compartido, categoría, prioridad, edición y resumen; un artículo personal sin asignación queda a nombre de quien lo crea.

### HU-14 — Presupuesto

- Un participante consulta total, gastado, restante, porcentaje y totales por categoría.
- Los importes conservan precisión de dos decimales.
- La pantalla muestra el resumen, cuota por persona y gasto promedio por participante. El estado pasa a alerta desde el 80% y a excedido cuando el gasto supera el presupuesto; con cero participantes, las cuotas se muestran como no disponibles.

## Seguimiento de issues

HU-01 a HU-14 son identificadores funcionales del proyecto, no números de issue garantizados. Las autoras deben vincular cada HU con su issue real y actualizar el tablero al abrir el PR y al completar la revisión.
