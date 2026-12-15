import { api } from './api.js';
import { cargarMarcoViaje } from './trip-shell.js';
import { el, form, money, notify } from './ui.js';

const viajeId = new URLSearchParams(location.search).get('id');
let viaje = null;
let actividades = [];
let fechaSeleccionada = null;
let actividadEditando = null;

function fechaLegible(fecha) {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${fecha}T12:00:00`));
}

function ordenar(actividadesDia) {
  return [...actividadesDia].sort((a, b) => a.fecha.localeCompare(b.fecha)
    || a.hora.localeCompare(b.hora)
    || a.id - b.id);
}

function renderizarDias() {
  const fechas = [...new Set(actividades.map((actividad) => actividad.fecha))].sort();
  if (!fechaSeleccionada || !fechas.includes(fechaSeleccionada)) fechaSeleccionada = fechas[0] || null;

  const tabs = $('#activities-days').empty().prop('hidden', fechas.length === 0);
  fechas.forEach((fecha) => {
    const activa = fecha === fechaSeleccionada;
    tabs.append(el('button', `chip activity-day-tab${activa ? ' active' : ''}`, fechaLegible(fecha))
      .attr({ type: 'button', role: 'tab', 'aria-selected': String(activa) })
      .on('click', () => {
        fechaSeleccionada = fecha;
        renderizarDias();
      }));
  });
}

function renderizarActividades() {
  const lista = $('#activities-list').empty();
  const delDia = fechaSeleccionada
    ? ordenar(actividades.filter((actividad) => actividad.fecha === fechaSeleccionada))
    : [];
  const costos = delDia.map((actividad) => actividad.costo_estimado)
    .filter((costo) => costo !== null && costo !== undefined)
    .map(Number);
  const costoEstimado = costos.length
    ? ` · Costo estimado ${money(costos.reduce((suma, costo) => suma + costo, 0))}`
    : ' · Sin costos estimados';

  $('#activity-day-summary').text(fechaSeleccionada
    ? `${fechaLegible(fechaSeleccionada)} · ${delDia.length} ${delDia.length === 1 ? 'actividad' : 'actividades'}${costoEstimado}`
    : 'Aún no hay actividades para este viaje.');
  $('#activities-empty').prop('hidden', delDia.length > 0);

  delDia.forEach((actividad) => {
    const horario = actividad.hora_fin
      ? `${actividad.hora} – ${actividad.hora_fin}`
      : actividad.hora;
    const detalles = [horario, actividad.lugar].filter(Boolean).join(' · ');
    const metadatos = el('div', 'activity-meta').append(
      el('span', 'badge', actividad.categoria),
      el('span', 'muted', detalles),
    );
    if (actividad.costo_estimado !== null && actividad.costo_estimado !== undefined) {
      metadatos.append(el('span', 'badge', `Estimado ${money(actividad.costo_estimado)}`));
    }
    if (actividad.responsable?.nombre) {
      metadatos.append(el('span', 'muted', `Responsable: ${actividad.responsable.nombre}`));
    }

    const info = el('div', 'activity-info').append(
      el('strong', 'activity-title', actividad.titulo),
      metadatos,
    );
    if (actividad.descripcion) info.append(el('p', 'muted activity-description', actividad.descripcion));

    const editar = el('button', 'btn-ghost', 'Editar')
      .attr('type', 'button')
      .on('click', () => abrirEdicion(actividad));
    const eliminar = el('button', 'btn-ghost', 'Eliminar')
      .attr('type', 'button')
      .on('click', async () => {
        if (!window.confirm(`¿Eliminar la actividad «${actividad.titulo}»?`)) return;
        try {
          await api(`/viajes/${viajeId}/actividades/${actividad.id}`, 'DELETE');
          if (actividadEditando === actividad.id) cerrarFormulario();
          if (await cargarActividades()) notify('page-msg', 'Actividad eliminada.', true);
        } catch (error) {
          notify('page-msg', error.message);
        }
      });

    lista.append(el('li', 'activity-item').append(info, el('div', 'activity-actions').append(editar, eliminar)));
  });
}

async function cargarActividades() {
  try {
    const resultado = await api(`/viajes/${viajeId}/actividades`);
    if (!Array.isArray(resultado)) throw new Error('No se pudo leer la lista de actividades.');
    actividades = resultado;
    renderizarDias();
    renderizarActividades();
    return true;
  } catch (error) {
    notify('page-msg', error.message);
    return false;
  }
}

function abrirFormulario() {
  actividadEditando = null;
  $('#activity-form')[0].reset();
  $('#activity-form-heading').text('Nueva actividad');
  $('#btn-save-activity').text('Guardar actividad');
  $('#act-fecha').val(fechaSeleccionada || viaje.fecha_inicio);
  $('#activities-workspace').addClass('form-open');
  $('#activity-form-panel').prop('hidden', false);
  notify('activities-msg', '');
  document.getElementById('activity-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#act-titulo').trigger('focus');
}

function cerrarFormulario() {
  actividadEditando = null;
  $('#activity-form')[0].reset();
  $('#activity-form-heading').text('Nueva actividad');
  $('#btn-save-activity').text('Guardar actividad');
  $('#activities-workspace').removeClass('form-open');
  $('#activity-form-panel').prop('hidden', true);
  notify('activities-msg', '');
}

function abrirEdicion(actividad) {
  actividadEditando = actividad.id;
  fechaSeleccionada = actividad.fecha;
  renderizarDias();
  renderizarActividades();
  $('#act-titulo').val(actividad.titulo);
  $('#act-descripcion').val(actividad.descripcion || '');
  $('#act-lugar').val(actividad.lugar || '');
  $('#act-fecha').val(actividad.fecha);
  $('#act-hora').val(actividad.hora);
  $('#act-hora-fin').val(actividad.hora_fin || '');
  $('#act-costo').val(actividad.costo_estimado ?? '');

  const categoria = $('#act-categoria');
  if (!categoria.find('option').toArray().some((option) => option.value === actividad.categoria)) {
    categoria.append(el('option', '', actividad.categoria).val(actividad.categoria));
  }
  categoria.val(actividad.categoria || 'general');
  $('#act-responsable').val(actividad.responsable ? String(actividad.responsable.id) : '');
  $('#activity-form-heading').text('Editar actividad');
  $('#btn-save-activity').text('Guardar cambios');
  $('#activities-workspace').addClass('form-open');
  $('#activity-form-panel').prop('hidden', false);
  notify('activities-msg', '');
  document.getElementById('activity-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#btn-new-activity').on('click', abrirFormulario);
$('#btn-cancel-activity, #btn-cancel-activity-text').on('click', cerrarFormulario);

$('#activity-form').on('submit', async (event) => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;

  const raw = form(event.currentTarget);
  const payload = {
    titulo: raw.titulo,
    descripcion: raw.descripcion || null,
    lugar: raw.lugar || null,
    categoria: raw.categoria,
    fecha: raw.fecha,
    hora: raw.hora,
    hora_fin: raw.hora_fin || null,
    costo_estimado: raw.costo_estimado === '' ? null : Number(raw.costo_estimado),
    responsable_id: raw.responsable_id ? Number(raw.responsable_id) : null,
  };
  const boton = $('#btn-save-activity').prop('disabled', true);
  try {
    let mensaje;
    if (actividadEditando !== null) {
      await api(`/viajes/${viajeId}/actividades/${actividadEditando}`, 'PUT', payload);
      mensaje = 'Actividad actualizada.';
    } else {
      await api(`/viajes/${viajeId}/actividades`, 'POST', payload);
      mensaje = 'Actividad agregada al itinerario.';
    }
    fechaSeleccionada = payload.fecha;
    cerrarFormulario();
    if (await cargarActividades()) notify('page-msg', mensaje, true);
  } catch (error) {
    notify('activities-msg', error.message);
  } finally {
    boton.prop('disabled', false);
  }
});

if (!/^[1-9]\d*$/.test(viajeId || '')) {
  location.href = 'trips.html';
} else {
  viaje = await cargarMarcoViaje(viajeId, 'activities', 'page-msg');
  if (viaje) {
    document.title = `Actividades · ${viaje.nombre} · TripSplit`;
    $('#page-context').text(`${viaje.nombre} · ${viaje.destino}`);
    $('#back-to-trip').attr('href', `trip.html?id=${encodeURIComponent(viajeId)}`);
    $('#act-fecha').attr({ min: viaje.fecha_inicio, max: viaje.fecha_fin });
    const responsables = $('#act-responsable').empty().append(el('option', '', 'Sin responsable').val(''));
    viaje.participantes.forEach((persona) => {
      responsables.append(el('option', '', persona.nombre).val(String(persona.id)));
    });
    await cargarActividades();
  }
}
