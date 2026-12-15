# Lista de verificación para una entrega

## Antes de publicar

- [ ] Revisar el contrato de la API y confirmar que las pantallas coinciden con `docs/api.md`.
- [ ] Ejecutar build, pruebas unitarias, pruebas de integración con una base aislada y Playwright.
- [ ] Revisar el resultado de CI y resolver los fallos; no considerar el objetivo de cobertura cumplido hasta medirlo y acordar el umbral final.
- [ ] Verificar el contenedor con una configuración limpia y una base MySQL nueva.
- [ ] Confirmar que `JWT_SECRET`, credenciales de base de datos y configuración de despliegue son secretos del entorno y no valores de ejemplo.
- [ ] Configurar HTTPS, `CORS_ORIGIN` con el origen final y persistencia/respaldos de MySQL en el host de despliegue.
- [ ] Revisar dependencias vulnerables y actualizar notas de versión y documentación.
- [ ] Probar los flujos principales con una cuenta de prueba y no con datos personales o de producción.

## Despliegue en un host compatible con Docker

El repositorio incluye `Dockerfile` y `docker-compose.yml` para construir la aplicación y MySQL. El despliegue debe ejecutarlo la persona responsable en el host elegido, tras completar `server/.env` con secretos reales y configurar HTTPS y respaldos. No se publica automáticamente desde CI ni se incluyen credenciales de un proveedor en este repositorio.
