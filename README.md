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
1. `npm install`
2. Crear la base de datos: `mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS tripsplit CHARACTER SET utf8mb4;"`.
3. Importar el esquema: `mysql -u root -p tripsplit < server/database/schema.sql`.
4. Copiar `.env.example` a `.env`, completar los valores y generar el `JWT_SECRET` aleatorio con:
   `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
   La contraseña de `DB_PASSWORD` debe ser fuerte y la defines tú al crear el usuario de MySQL (no usar contraseñas de ejemplo).
   (nunca subir `.env`).
5. Ejecutar `npm start` y abrir http://localhost:3000.

## Pruebas de integración
Las pruebas vacían las tablas `participantes_viaje`, `viajes` y `usuarios`. Nunca ejecutes `npm test` contra una base de datos con información que quieras conservar.

1. Crear una base de datos aislada: `mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS tripsplit_test CHARACTER SET utf8mb4;"`.
2. Importar el esquema: `mysql -u root -p tripsplit_test < server/database/schema.sql`.
3. Cambiar temporalmente `DB_NAME=tripsplit_test` en `.env`.
4. Ejecutar `npm test`.

## Estructura
`client/` frontend (HTML, CSS y JS del navegador) · `server/` backend: `src/{routes,middlewares,controllers,models,config}`, `tests/` y `database/` (esquema SQL) · `docs/`
