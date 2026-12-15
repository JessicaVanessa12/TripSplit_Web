# Seguridad

## Controles implementados

- Contraseñas con hash bcrypt; los mensajes de inicio de sesión no distinguen entre correo inexistente y contraseña incorrecta.
- JWT con expiración configurable. El servidor no arranca si falta `JWT_SECRET` o tiene menos de 32 caracteres.
- Límite del cuerpo JSON de 10 KB, Helmet, CORS limitado a un origen HTTP/HTTPS exacto y rate limit de registro e inicio de sesión.
- Validación y normalización de campos en el servidor; consultas MySQL parametrizadas.
- Autorización por sesión, pertenencia al viaje y rol de organizador para las operaciones que lo requieren.
- Respuestas de error internas genéricas; no incluyen mensajes SQL ni detalles técnicos.
- El token del navegador se guarda en `sessionStorage` y el contenido de usuarios se inserta como texto, no como HTML.

## Operación segura

1. Generar un `JWT_SECRET` aleatorio de al menos 32 caracteres y usar credenciales MySQL distintas de root para la aplicación.
2. No subir `server/.env`, secretos de CI ni credenciales de despliegue. Usar secretos del entorno donde se despliega.
3. En producción, servir la aplicación únicamente detrás de HTTPS y configurar `CORS_ORIGIN` con el origen público exacto.
4. No ejecutar las pruebas de integración contra una base con datos que se quieran conservar: las pruebas vacían tablas de `tripsplit_test`.
5. Mantener Node, dependencias, MySQL y la imagen de contenedor actualizados; revisar los resultados del workflow antes de publicar.

El proyecto no almacena datos de tarjetas ni procesa transacciones bancarias: los pagos son registros manuales de liquidación entre participantes.
