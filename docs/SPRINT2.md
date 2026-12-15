# Sprint 2 – Evidencia y plan de revisión (26/27 oct)

## Metas comprometidas
| HU | Descripción | Responsable | Endpoint | Estado |
|----|-------------|-------------|----------|--------|
| HU-01 | Registro | Jessica | POST /api/auth/registro | Hecha |
| HU-02 | Login | Jessica | POST /api/auth/login | Hecha |
| HU-03 | Crear viaje | Danna | POST /api/viajes | Hecha |
| HU-04 | Ver mis viajes | Danna | GET /api/viajes, GET /api/viajes/:id | Hecha |
| HU-05 | Agregar/retirar participantes | Jessica | POST/DELETE /api/viajes/:id/participantes | Hecha |

## Separación de responsabilidades
`routes -> middlewares -> controllers -> services -> dataSources -> MySQL`. Las rutas aplican autenticación, autorización y validación; los controladores gestionan HTTP, los servicios contienen la lógica de negocio y los data sources encapsulan SQL parametrizado. Los modelos representan los datos del dominio y las filas recuperadas.

## Seguridad demostrable
bcrypt (hash), JWT, validación y saneamiento en servidor, SQL parametrizado, helmet, CORS restringido al origen configurado (el servidor falla al iniciar si falta o es inválido), rate limit en login/registro,
mensajes genéricos (401), 403 por pertenencia/rol, secretos en .env (fuera de Git).

## Pruebas (server/tests/api.test.ts)
Cubren CP-S01 a CP-S05, CP-S07, CP-S08 y CP-S12 del plan de seguridad: flujos exitosos, entradas inválidas y restricciones de acceso.

