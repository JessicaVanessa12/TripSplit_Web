# Cliente de TripSplit

Esta carpeta tiene todo lo que se ejecuta en el navegador. No tiene lógica del servidor ni acceso a la base de datos.

## Estructura
- `index.html`: inicio de sesión y registro.
- `trips.html`: lista de viajes del usuario.
- `trip.html`: detalle de un viaje.
- `css/`: estilos (base, layout, componentes y páginas).
- `js/`: scripts de cada página. `api.js` es el único archivo que se comunica con el servidor.

## Cómo funciona
Los archivos son estáticos y los sirve el mismo servidor Express desde la carpeta `client/`, por eso se abren en http://localhost:3000 después de correr `npm start` en la raíz del proyecto.

El cliente se comunica con el servidor únicamente por las rutas `/api/...`, con `fetch`, mandando el token en el encabezado `Authorization`. Si el servidor responde 401, la sesión se borra y vuelve al inicio.

## Reglas para esta carpeta
- No guardar secretos ni contraseñas aquí, todo lo que está en `client/` lo puede leer cualquiera desde el navegador.
- Todas las llamadas al servidor pasan por `js/api.js`.

## Dependencias
- jQuery: se instala con `npm install` dentro de `client/` y se carga en cada página desde `node_modules/jquery/dist/jquery.min.js`. Se instala con npm y no con un CDN porque el servidor usa helmet, que bloquea scripts de otros dominios.