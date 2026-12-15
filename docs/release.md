# Lista de verificación para una entrega

## Verificado en esta entrega

- [x] El flujo de invitación documentado y la interfaz usan `codigo_invitacion`, solicitud pendiente y aprobación del organizador.
- [x] `npm run build --prefix server`: compilación aprobada.
- [x] Con `DB_NAME=tripsplit_test`, `npm test --prefix server`: 26 suites y 435 pruebas aprobadas.
- [x] Cobertura de Jest: sentencias 97.28%, ramas 94.02%, funciones 100% y líneas 98.34%; supera el 90% en las cuatro métricas.
- [x] Con `CI=true` y Playwright apuntando a `tripsplit_test`, `npm run test:e2e`: 1 prueba aprobada.
- [x] `npm audit --prefix server`, `npm audit --prefix client` y `npm audit`: 0 vulnerabilidades reportadas.
- [x] `.github/workflows/ci.yml` configura MySQL aislado, build, pruebas del servidor y E2E, y construcción de la imagen Docker; no configura publicación ni despliegue.

## Pendiente antes de una publicación manual

- [ ] Confirmar que la ejecución de CI en GitHub Actions termine correctamente para la revisión que se vaya a entregar.
- [ ] Verificar el contenedor desde una configuración limpia y con una base MySQL nueva. Docker Engine no está disponible en el entorno local donde se hizo esta revisión.
- [ ] Revisar que `JWT_SECRET`, las credenciales de base de datos y demás secretos sean valores propios del entorno, no ejemplos.
- [ ] Configurar HTTPS, `CORS_ORIGIN` con el origen final y persistencia y respaldos de MySQL en el host elegido.
- [ ] Actualizar las notas de versión y la documentación de publicación cuando se elija el host.

## Despliegue: fuera del alcance de esta entrega

Esta entrega no publica la aplicación en un host ni configura un despliegue automático. El workflow de CI verifica el proyecto y construye `tripsplit:ci` únicamente en el runner; no sube la imagen a un registro ni la despliega. `Dockerfile` y `docker-compose.yml` ofrecen una base para ejecutar la aplicación y MySQL, pero su configuración y despliegue público quedan pendientes.

Para una publicación posterior, la persona responsable deberá elegir el host y el registro de imágenes, provisionar secretos reales, configurar HTTPS y `CORS_ORIGIN`, validar la inicialización de MySQL y definir respaldos y operación. Estas acciones no forman parte del alcance de esta entrega.
