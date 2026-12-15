import { api, session } from './api.js';
import { notify } from './ui.js';

const SECCIONES = [
  { id: 'overview', nombre: 'Resumen', pagina: 'trip.html' },
  { id: 'activities', nombre: 'Actividades', pagina: 'actividades.html' },
  { id: 'balances', nombre: 'Balances', pagina: 'balances.html' },
  { id: 'luggage', nombre: 'Equipaje', pagina: 'equipaje.html' },
  { id: 'budget', nombre: 'Presupuesto', pagina: 'presupuesto.html' },
];

function crearEnlace(texto, destino, activo) {
  const enlace = document.createElement('a');
  enlace.textContent = texto;
  enlace.href = destino;
  if (activo) {
    enlace.classList.add('active');
    enlace.setAttribute('aria-current', 'page');
  }
  return enlace;
}

function renderizarCabecera(viaje, viajeId, seccionActiva, usuario) {
  const raiz = document.getElementById('trip-shell');
  if (!raiz) throw new Error('No se encontró el contenedor de navegación del viaje.');

  const encabezado = document.createElement('header');
  encabezado.className = 'topbar';

  const marca = crearEnlace('TripSplit', 'trips.html', false);
  marca.className = 'brand';
  const icono = document.createElement('span');
  icono.className = 'brand-mark';
  icono.textContent = 'T';
  marca.prepend(icono);
  encabezado.append(marca);

  const navegacion = document.createElement('nav');
  navegacion.className = 'nav';
  navegacion.setAttribute('aria-label', `Secciones de ${viaje.nombre}`);
  for (const seccion of SECCIONES) {
    const url = `${seccion.pagina}?id=${encodeURIComponent(viajeId)}`;
    navegacion.append(crearEnlace(seccion.nombre, url, seccion.id === seccionActiva));
  }
  encabezado.append(navegacion);

  const usuarioBox = document.createElement('div');
  usuarioBox.className = 'user';
  const nombre = document.createElement('span');
  nombre.id = 'user-name';
  nombre.textContent = usuario.nombre;
  const cerrar = document.createElement('button');
  cerrar.id = 'btn-logout';
  cerrar.className = 'btn-ghost';
  cerrar.type = 'button';
  cerrar.textContent = 'Cerrar sesión';
  cerrar.addEventListener('click', () => {
    session.clear();
    location.href = 'index.html';
  });
  usuarioBox.append(nombre, cerrar);
  encabezado.append(usuarioBox);

  raiz.replaceWith(encabezado);
  encabezado.id = 'trip-shell';
}

export async function cargarMarcoViaje(viajeId, seccionActiva, mensajeId) {
  const sesion = session.get();
  if (!sesion) {
    location.href = 'index.html';
    return null;
  }

  try {
    const viaje = await api(`/viajes/${viajeId}`);
    renderizarCabecera(viaje, viajeId, seccionActiva, sesion.user);
    return viaje;
  } catch (error) {
    notify(mensajeId, error.message);
    setTimeout(() => { location.href = 'trips.html'; }, 1500);
    return null;
  }
}
