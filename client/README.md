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
- jQuery: se instala con `npm install` dentro de `client/` y se carga en cada página desde `node_modules/jquery/dist/jquery.min.js`, antes de los scripts de cada página. Se instala con npm y no con un CDN porque el servidor usa helmet, que bloquea scripts de otros dominios.

## Por qué usamos jQuery
Solo lo usamos para manejar el DOM y los eventos de la página:
- Seleccionar elementos con `$('#id')` o `$('.clase')`, más corto que `getElementById` y `querySelectorAll`.
- Eventos con `.on('click')` y `.on('submit')`, que se pueden encadenar.
- Cambiar contenido con `.text()`, `.prop()`, `.toggleClass()`, `.empty()` y `.append()`.
- Todo el texto se inserta con `.text()` y nunca con `.html()`, para evitar XSS con datos de otros usuarios.

Las peticiones al servidor no usan jQuery, siguen con `fetch` en `js/api.js`.

## Por qué usamos fetch para las peticiones
Todas las peticiones al servidor salen de la función `api()` de `js/api.js` y usan `fetch`:
- Ya viene en el navegador, no hay que instalar nada.
- Trabaja con promesas y `async/await`, que es como están escritas las páginas.
- No depende de jQuery. jQuery solo se usa para el DOM, así que si se cambia, la comunicación con el servidor no se ve afectada.
- `XMLHttpRequest` necesita más código con callbacks para lo mismo, y `axios` agregaría una dependencia que no necesitamos porque el cliente son archivos estáticos sin empaquetador.
- Tenerlo en una sola función permite agregar el token, mandar el JSON y manejar los errores en un solo lugar.

`fetch` no lanza error cuando el servidor responde 400 o 401, por eso `api()` revisa `res.ok` y muestra el mensaje que manda el servidor.