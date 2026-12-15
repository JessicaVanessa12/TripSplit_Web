# Arquitectura de TripSplit

## Componentes

- **Cliente:** páginas HTML, estilos CSS y módulos JavaScript en `client/`. `api.js` agrega la sesión a las solicitudes HTTP y `ui.js` centraliza el formato y los componentes de interfaz.
- **Servidor:** Express sirve los archivos estáticos del cliente y expone la API JSON. Las rutas aplican autenticación, permisos y validación antes de llamar a los controladores.
- **Persistencia:** MySQL almacena usuarios, viajes, participantes, actividades, gastos, pagos y equipaje. Las consultas parametrizadas se concentran en `server/src/dataSources/`.

## Flujo de una solicitud

`Página del navegador → api.js → ruta Express → middleware → controlador → servicio → data source → MySQL`

Los controladores traducen solicitudes/respuestas HTTP. Las reglas de negocio y cálculos pertenecen a los servicios; los data sources encapsulan el SQL. Los modelos representan los resultados usados por el resto del servidor.

## Límites de acceso

- `requireAuth` valida el JWT y obtiene el usuario de la sesión.
- `requireTripMember` verifica existencia y participación; `requireOrganizer` protege las operaciones exclusivas del organizador.
- Las rutas de cada sección usan `validate` para normalizar cuerpos y `validateIds` para los parámetros.
- El cliente se sirve desde el mismo origen que la API en la configuración local y en el contenedor.

## Flujos financieros

Los gastos se reparten en centavos para que las partes sumen exactamente el total. Saldos y transferencias se calculan a partir de gastos y pagos. El resumen de presupuesto agrupa gastos por categoría y calcula el porcentaje utilizado y el excedente.

Los pagos de liquidación bloquean el viaje en una transacción antes de recalcular los saldos y guardar el pago; así se evita pagar dos veces una deuda cuando llegan solicitudes simultáneas.
