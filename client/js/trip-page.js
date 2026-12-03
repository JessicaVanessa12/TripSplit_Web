import { api } from './api.js';
import { el, form, notify, money, avatar, requireSession } from './ui.js';

requireSession();
const id = new URLSearchParams(location.search).get('id');
if (!/^[1-9]\d*$/.test(id || '')) location.href = 'trips.html';

let editingActivityId = null;

function resetActivityForm() {
  editingActivityId = null;
  $('#activity-form')[0].reset();
  $('#btn-save-activity').text('Agregar actividad');
  $('#btn-cancel-activity').prop('hidden', true);
}

function startEditActivity(act) {
  editingActivityId = act.id;
  $('#act-titulo').val(act.titulo);
  $('#act-fecha').val(act.fecha);
  $('#act-hora').val(act.hora);
  $('#act-lugar').val(act.lugar || '');
  $('#act-descripcion').val(act.descripcion || '');
  $('#btn-save-activity').text('Guardar cambios');
  $('#btn-cancel-activity').prop('hidden', false);
  notify('activities-msg', '');
}

function renderActivities(items) {
  const list = $('#activities-list').empty();
  $('#activities-empty').prop('hidden', items.length > 0);
  items.forEach((act) => {
    const metaParts = [`${act.fecha} · ${act.hora}`];
    if (act.lugar) metaParts.push(act.lugar);

    const info = el('div').append(
      el('strong', '', act.titulo),
      el('div', 'muted', metaParts.join(' · '))
    );
    if (act.descripcion) {
      info.append(el('div', 'muted', act.descripcion));
    }

    const btnEdit = el('button', 'btn-ghost', 'Editar')
      .attr('type', 'button')
      .on('click', () => startEditActivity(act));

    const btnDelete = el('button', 'btn-ghost', 'Eliminar')
      .attr('type', 'button')
      .on('click', async () => {
        try {
          await api(`/viajes/${id}/actividades/${act.id}`, 'DELETE');
          if (editingActivityId === act.id) resetActivityForm();
          notify('activities-msg', 'Actividad eliminada.', true);
          await loadActivities();
        } catch (err) {
          notify('activities-msg', err.message);
        }
      });

    const actions = el('div', 'person').append(btnEdit, btnDelete);
    list.append(el('li').append(info, actions));
  });
}

async function loadActivities() {
  try {
    const items = await api(`/viajes/${id}/actividades`);
    renderActivities(items);
  } catch (err) {
    notify('activities-msg', err.message);
  }
}

async function load() {
  let t;
  try {
    t = await api('/viajes/' + id);
  } catch (err) {
    notify('trip-msg', err.message);
    setTimeout(() => { location.href = 'trips.html'; }, 1500);
    return;
  }
  const org = t.rol === 'organizador';
  document.title = t.nombre + ' · TripSplit';
  $('#t-name').text(t.nombre);
  $('#t-dest').text(t.destino);
  $('#t-dates').text(`${t.fecha_inicio} al ${t.fecha_fin}`);
  $('#t-budget').text(money(t.presupuesto_total));
  $('#t-role').text(org ? 'Organizador' : 'Participante');
  $('#t-code').text(t.codigo_invitacion);
  $('#t-count').text(t.participantes.length + ' viajeros');
  $('#t-faces').empty().append(...t.participantes.map((p) => avatar(p.nombre)));
  $('#add-form').prop('hidden', !org);

  const ul = $('#people').empty();
  t.participantes.forEach((p) => {
    const esOrganizador = p.rol === 'organizador';
    const info = el('div').append(el('strong', '', p.nombre), el('div', 'muted', p.correo));
    const who = el('div', 'person').append(avatar(p.nombre), info);
    const right = el('div', 'person').append(
      el('span', 'badge ' + (esOrganizador ? 'badge-org' : ''), esOrganizador ? 'Organizador' : 'Participante')
    );
    if (org && !esOrganizador) {
      const b = el('button', 'btn-ghost', 'Quitar').attr('type', 'button').on('click', async () => {
        try {
          await api(`/viajes/${id}/participantes/${p.id}`, 'DELETE');
          load();
        } catch (e) {
          notify('people-msg', e.message);
        }
      });
      right.append(b);
    }
    ul.append(el('li').append(who, right));
  });

  await loadActivities();
}

$('#btn-cancel-activity').on('click', () => {
  resetActivityForm();
  notify('activities-msg', '');
});

$('#activity-form').on('submit', async (e) => {
  e.preventDefault();
  const payload = form(e.target);
  try {
    if (editingActivityId) {
      await api(`/viajes/${id}/actividades/${editingActivityId}`, 'PUT', payload);
      notify('activities-msg', 'Actividad actualizada.', true);
    } else {
      await api(`/viajes/${id}/actividades`, 'POST', payload);
      notify('activities-msg', 'Actividad agregada.', true);
    }
    resetActivityForm();
    await loadActivities();
  } catch (err) {
    notify('activities-msg', err.message);
  }
});

$('#add-form').on('submit', async (e) => {
  e.preventDefault();
  try {
    await api(`/viajes/${id}/participantes`, 'POST', form(e.target));
    e.target.reset();
    notify('people-msg', 'Participante agregado.', true);
    load();
  } catch (err) {
    notify('people-msg', err.message);
  }
});

load();
