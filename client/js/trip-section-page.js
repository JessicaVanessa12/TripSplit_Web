import { cargarMarcoViaje } from './trip-shell.js';
import { notify } from './ui.js';

const CONFIGURACION = {
  activities: {
    titulo: 'Itinerario y actividades',
    descripcion: 'Consulta y organiza los planes del grupo por fecha y hora.',
    ancla: 'activities-heading',
    textoEnlace: 'Abrir actividades en el resumen del viaje',
  },
  balances: {
    titulo: 'Balances y transferencias',
    descripcion: 'Revisa los saldos y las transferencias sugeridas entre participantes.',
    ancla: 'balances-heading',
    textoEnlace: 'Abrir balances en el resumen del viaje',
  },
  luggage: {
    titulo: 'Lista de equipaje',
    descripcion: 'Coordina los artículos del grupo y su estado de preparación.',
    ancla: 'luggage-heading',
    textoEnlace: 'Abrir equipaje en el resumen del viaje',
  },
  budget: {
    titulo: 'Presupuesto del viaje',
    descripcion: 'Consulta el presupuesto y los gastos compartidos del viaje.',
    ancla: 'expenses-heading',
    textoEnlace: 'Abrir gastos en el resumen del viaje',
  },
};

const seccion = document.body.dataset.section;
const configuracion = CONFIGURACION[seccion];
const viajeId = new URLSearchParams(location.search).get('id');

if (!configuracion || !/^[1-9]\d*$/.test(viajeId || '')) {
  location.href = 'trips.html';
} else {
  const viaje = await cargarMarcoViaje(viajeId, seccion, 'page-msg');
  if (viaje) {
    document.title = `${configuracion.titulo} · ${viaje.nombre} · TripSplit`;
    document.getElementById('page-title').textContent = configuracion.titulo;
    document.getElementById('page-description').textContent = configuracion.descripcion;
    document.getElementById('page-context').textContent = `${viaje.nombre} · ${viaje.destino}`;

    const enlace = document.getElementById('section-link');
    enlace.href = `trip.html?id=${encodeURIComponent(viajeId)}#${configuracion.ancla}`;
    enlace.textContent = configuracion.textoEnlace;
    notify('page-msg', '');
  }
}
