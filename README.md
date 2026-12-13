# TripSplit – Planificador de Viajes y Gastos Compartidos

TripSplit es una aplicación web diseñada para simplificar la organización de viajes en grupo y automatizar el control de finanzas compartidas. Permite centralizar en un solo lugar itinerarios, listas de equipaje, presupuestos y el cálculo de saldos entre participantes.


## Equipo de Desarrollo

* **Danna Sofía Morales Esparza**
* **Jessica Vanessa Martínez de la Rosa**


## Tecnologías y Herramientas

* **Frontend:** HTML5, CSS3, JavaScript
* **Backend:** Node.js
* **Base de Datos:** MySQL 
* **Control de Versiones:** Git & GitHub


## Funcionalidades Principales

* **Gestión de Viajes y Participantes:** Registro de datos generales e integración de integrantes.
* **Itinerario Dinámico:** Organización de actividades por día, fecha y hora.
* **Calculadora de Gastos Compartidos & Saldos:** Registro de compras (hospedaje, transporte, comida) y cálculo automático de saldos (quién le debe a quién).
* **Checklist de Equipaje:** Lista interactiva de cosas por llevar.
* **Presupuesto & Resumen Gráfico:** Gráficas en tiempo real para visualizar el presupuesto consumido vs. disponible.

## Instalación
1. Instalar las dependencias del servidor: `cd server` y luego `npm install`.
2. Instalar las dependencias del cliente: `cd client` y luego `npm install` (instala jQuery).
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

## Pruebas de integración
Las pruebas vacían las tablas de `tripsplit_test`, incluidas `solicitudes_union`, `participantes_viaje`, `viajes` y `usuarios`. Nunca ejecutes `npm test` contra una base de datos con información que quieras conservar.

1. Crear una base de datos aislada: `mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS tripsplit_test CHARACTER SET utf8mb4;"`.
2. Importar el esquema: `mysql -u root -p tripsplit_test < server/database/schema.sql`.
3. Cambiar temporalmente `DB_NAME=tripsplit_test` en `server/.env`.
4. Dentro de `server/`, ejecutar `npm test`.

## Estructura
`client/` frontend (HTML, CSS y JS del navegador, con su `package.json`) · `server/` backend (su `package.json`, `.env`, `src/{routes,middlewares,controllers,models,config}`, `tests/` y `database/`) · `docs/`
El servidor está escrito en TypeScript con módulos (`import`/`export`): `server/src` es el código, `server/tests` las pruebas, y `server/dist` el JavaScript compilado (no se sube al repositorio).

## Por qué TypeScript
Se usa TypeScript en el servidor porque los tipos detectan errores al compilar (por ejemplo, usar un dato que no existe o con el tipo equivocado) y dejan claro qué datos recibe y devuelve cada función. Se usan módulos (`import`/`export`) para que cada archivo declare lo que necesita. El código compila a JavaScript con `tsc`, y las pruebas corren con `ts-jest`.

