# TripSplit – Planificador de Viajes y Gastos Compartidos

TripSplit es una aplicación web diseñada para simplificar la organización de viajes en grupo y automatizar el control de finanzas compartidas. Permite centralizar en un solo lugar itinerarios, listas de equipaje, presupuestos y el cálculo de saldos entre participantes.


## Equipo de Desarrollo

* **Danna Sofía Morales Esparza**
* **Jessica Vanessa Martínez de la Rosa**


## Tecnologías y Herramientas

* **Frontend:** HTML5, CSS3, JavaScript
* **Backend:** Node.js y TypeScript
* **Base de Datos:** MySQL 
* **Pruebas E2E:** Playwright

## Documentación

| Documento | Contenido |
| --- | --- |
| [Requisitos](docs/requirements/requirements.md) | Alcance funcional, actores y requisitos de calidad |
| [Historias de usuario](docs/user-stories/user-stories.md) | HU-01 a HU-14 y criterios de aceptación |
| [Casos de uso](docs/use-cases/use-cases.md) | Flujos principales y controles comunes |
| [Plan de sprints](docs/sprint-plan/sprint-plan.md) | Dependencias, responsables y estado observado |
| [Arquitectura](docs/architecture.md) | Componentes y separación de responsabilidades |
| [Modelo ER](docs/er-diagram/diagram.md) | Entidades y relaciones del esquema |
| [Seguridad](docs/security.md) | Controles y recomendaciones de operación |
| [Contrato API](docs/api.md) | Rutas, cuerpos, respuestas y errores |
| [Lista de entrega](docs/release.md) | Validaciones realizadas y pendientes explícitos |

## Funcionalidades Principales

* **Gestión de Viajes y Participantes:** Registro de datos generales e integración de integrantes.
* **Itinerario Dinámico:** Organización de actividades por día, fecha y hora.
* **Calculadora de Gastos Compartidos & Saldos:** Registro de compras (hospedaje, transporte, comida) y cálculo automático de saldos (quién le debe a quién).
* **Checklist de Equipaje:** Lista interactiva de cosas por llevar.
* **Presupuesto & Resumen Gráfico:** Gráficas en tiempo real para visualizar el presupuesto consumido vs. disponible.

## Instalación
1. Instalar las dependencias del servidor desde la raíz: `npm ci --prefix server`.
2. Instalar las dependencias del cliente desde la raíz: `npm ci --prefix client` (instala jQuery).
3. Crear la base de datos: `mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS tripsplit CHARACTER SET utf8mb4;"`.
4. Importar el esquema (desde la raíz del proyecto): `mysql -u root -p tripsplit < server/database/schema.sql`.
   En Windows con XAMPP, inicia MySQL desde XAMPP Control Panel. Si PowerShell no reconoce `mysql`, agrega el directorio de XAMPP al PATH de esa sesión: `$env:Path += ';C:\xampp\mysql\bin'` (ajusta la ruta si instalaste XAMPP en otro lugar). Para importar el esquema desde PowerShell, ejecuta la redirección dentro de `cmd.exe`: `cmd.exe /c "mysql -u root -p tripsplit < server\database\schema.sql"`.
5. Dentro de `server/`, copiar `.env.example` a `.env`, completar los valores y generar el `JWT_SECRET` aleatorio con:
   `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
   La contraseña de `DB_PASSWORD` debe ser fuerte y la defines tú al crear el usuario de MySQL (no usar contraseñas de ejemplo).
   `CORS_ORIGIN` debe ser el origen HTTP/HTTPS del cliente (por ejemplo, `http://localhost:3000`), sin ruta ni slash final; el servidor no inicia si falta o es inválido.
   (nunca subir `.env`).
6. Dentro de `server/`, ejecutar `npm start` (compila el TypeScript a `server/dist` y arranca) y abrir http://localhost:3000.

El cliente (`client/`) tiene su propio `package.json`. Lo sirve el mismo servidor, así que no se ejecuta aparte.

## Arquitectura
El flujo es `cliente → rutas/middlewares → controladores → servicios → data sources → MySQL`. Las reglas y contratos se describen en [docs/architecture.md](docs/architecture.md) y [docs/api.md](docs/api.md). Las medidas y recomendaciones de seguridad están en [docs/security.md](docs/security.md).

## Pruebas de integración
Las pruebas vacían las tablas de `tripsplit_test`, incluidas `solicitudes_union`, `participantes_viaje`, `viajes` y `usuarios`. Nunca ejecutes `npm test` contra una base de datos con información que quieras conservar.

1. Crear una base de datos aislada: `mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS tripsplit_test CHARACTER SET utf8mb4;"`.
2. Importar el esquema: `mysql -u root -p tripsplit_test < server/database/schema.sql`.
3. Cambiar temporalmente `DB_NAME=tripsplit_test` en `server/.env`.
4. Dentro de `server/`, ejecutar `npm test`.

## Pruebas E2E
Las pruebas Playwright crean una cuenta y un viaje en una base aislada; no las apuntes a una base con datos que quieras conservar.

1. Instalar Playwright desde la raíz: `npm ci`.
2. Crear `tripsplit_test`, importar `server/database/schema.sql` y definir `E2E_DB_HOST`, `E2E_DB_USER` y `E2E_DB_PASSWORD` si los valores locales no son `127.0.0.1`, `root` y contraseña vacía.
3. Instalar Chromium: `npx playwright install chromium`.
4. Ejecutar desde la raíz: `npm run test:e2e`.

En PowerShell, configura las credenciales de tu base de pruebas antes de ejecutarlas (ajusta usuario y contraseña a tu instalación):

```powershell
$env:E2E_DB_HOST = '127.0.0.1'
$env:E2E_DB_USER = 'tripsplit_user'
$env:E2E_DB_PASSWORD = 'tu_contraseña'
$env:E2E_DB_NAME = 'tripsplit_test'
npm run test:e2e
```

El workflow de GitHub Actions prepara MySQL aislado, compila el servidor y ejecuta pruebas del servidor y E2E.

## Docker
Después de copiar `server/.env.example` a `server/.env` y completar contraseñas fuertes, `JWT_SECRET` y `MYSQL_ROOT_PASSWORD`, inicia los servicios desde la raíz:

```powershell
docker compose --env-file server/.env up --build
```

La aplicación queda disponible en `http://localhost:3000`. MySQL no publica un puerto al host y conserva sus datos en el volumen `tripsplit-data`. Para un despliegue público también se requiere configurar HTTPS, secretos propios del entorno, respaldos y el origen final en `CORS_ORIGIN`; el workflow CI no publica ni despliega automáticamente.

## Estructura
`client/` frontend (HTML, CSS y JS del navegador, con su `package.json`) · `server/` backend (su `package.json`, `.env`, `src/{routes,middlewares,controllers,models,config}`, `tests/` y `database/`) · `tests/e2e/` pruebas Playwright · `docs/`
El servidor está escrito en TypeScript con módulos (`import`/`export`): `server/src` es el código, `server/tests` las pruebas, y `server/dist` el JavaScript compilado (no se sube al repositorio).

## Por qué TypeScript
Se usa TypeScript en el servidor porque los tipos detectan errores al compilar (por ejemplo, usar un dato que no existe o con el tipo equivocado) y dejan claro qué datos recibe y devuelve cada función. Se usan módulos (`import`/`export`) para que cada archivo declare lo que necesita. El código compila a JavaScript con `tsc`, y las pruebas corren con `ts-jest`.

