import { api } from './api.js';
import { el, form, notify, money, avatar } from './ui.js';
import { cargarMarcoViaje } from './trip-shell.js';

const id = new URLSearchParams(location.search).get('id');
if (!/^[1-9]\d*$/.test(id || '')) location.href = 'trips.html';

function populateExpenseParticipants(participantes) {
  const payerSelect = $('#exp-pagador').empty();
  const box = $('#exp-participantes').empty();

  participantes.forEach((p) => {
    payerSelect.append(el('option', '', p.nombre).attr('value', String(p.id)));

    const chk = $('<input type="checkbox" class="exp-part-chk">')
      .val(String(p.id))
      .prop('checked', true);
    const lbl = el('label', 'person', p.nombre)
      .css({ gap: '0.35rem', cursor: 'pointer' })
      .prepend(chk);
    box.append(lbl);
  });
}

function renderExpenses(items) {
  const list = $('#expenses-list').empty();
  $('#expenses-empty').prop('hidden', items.length > 0);
  items.forEach((g) => {
    const pagadorNombre = g.pagado_por?.nombre || 'Participante';
    const info = el('div').append(
      el('strong', '', g.descripcion),
      el('div', 'muted', `${g.fecha} · ${g.categoria} · Pagó: ${pagadorNombre}`)
    );

    const montoBadge = el('span', 'badge', money(g.monto));
    const btnDelete = el('button', 'btn-ghost', 'Eliminar')
      .attr('type', 'button')
      .on('click', async () => {
        try {
          await api(`/viajes/${id}/gastos/${g.id}`, 'DELETE');
          notify('expenses-msg', 'Gasto eliminado.', true);
          await Promise.all([loadExpenses(), loadBalances()]);
        } catch (err) {
          notify('expenses-msg', err.message);
        }
      });

    const right = el('div', 'person').append(montoBadge, btnDelete);
    list.append(el('li').append(info, right));
  });
}

async function loadExpenses() {
  try {
    const items = await api(`/viajes/${id}/gastos`);
    renderExpenses(items);
  } catch (err) {
    notify('expenses-msg', err.message);
  }
}

function renderBalances(data) {
  const saldos = Array.isArray(data?.saldos) ? data.saldos : [];
  const transferencias = Array.isArray(data?.transferencias) ? data.transferencias : [];

  const balList = $('#balances-list').empty();
  saldos.forEach((s) => {
    const netoNum = Number(s.neto || 0);
    const estado = netoNum > 0.009
      ? `Le deben ${money(netoNum)}`
      : netoNum < -0.009
        ? `Debe ${money(Math.abs(netoNum))}`
        : 'A mano';

    const info = el('div').append(
      el('strong', '', s.nombre),
      el('div', 'muted', `Pagó: ${money(s.pagado)} · Parte: ${money(s.debe)}`)
    );
    balList.append(el('li').append(info, el('span', 'badge', estado)));
  });

  const trList = $('#transfers-list').empty();
  transferencias.forEach((tr) => {
    const deNombre = tr.de?.nombre || 'Integrante';
    const aNombre = tr.a?.nombre || 'Integrante';
    trList.append(
      el('li').append(
        el('span', '', `${deNombre} → ${aNombre}`),
        el('strong', '', money(tr.monto))
      )
    );
  });

  $('#balances-empty').prop('hidden', transferencias.length > 0);
}

async function loadBalances() {
  try {
    const data = await api(`/viajes/${id}/saldos`);
    renderBalances(data);
  } catch (err) {
    notify('balances-msg', err.message);
  }
}

async function load() {
  const t = await cargarMarcoViaje(id, 'overview', 'trip-msg');
  if (!t) return;
  const org = t.rol === 'organizador';
  document.title = t.nombre + ' · TripSplit';
  $('#t-name').text(t.nombre);
  $('#t-dest').text(t.destino);
  $('#t-dates').text(`${t.fecha_inicio} al ${t.fecha_fin}`);
  $('#t-budget').text(money(t.presupuesto_total));
  $('#t-role').text(org ? 'Organizador' : 'Participante');
  $('#t-code').text(t.codigo_invitacion);
  $('#btn-rotate-code').prop('hidden', !org);
  $('#t-count').text(t.participantes.length + ' viajeros');
  $('#t-faces').empty().append(...t.participantes.map((p) => avatar(p.nombre)));
  $('#add-form').prop('hidden', !org);
  $('#join-requests-section').prop('hidden', !org);
  populateExpenseParticipants(t.participantes);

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

  await Promise.all([
    loadExpenses(),
    loadBalances(),
    org ? loadJoinRequests() : Promise.resolve(),
  ]);
}

$('#btn-rotate-code').on('click', async () => {
  if (!window.confirm('El código actual dejará de funcionar para nuevas solicitudes. ¿Quieres generar uno nuevo?')) return;
  const button = $('#btn-rotate-code').prop('disabled', true);
  try {
    const resultado = await api(`/viajes/${id}/codigo-invitacion/rotar`, 'POST');
    $('#t-code').text(resultado.codigo_invitacion);
    notify('invite-code-msg', 'Código actualizado. Las solicitudes pendientes se conservan.', true);
  } catch (err) {
    notify('invite-code-msg', err.message);
  } finally {
    button.prop('disabled', false);
  }
});

function renderJoinRequests(solicitudes) {
  const list = $('#join-requests').empty();
  $('#join-requests-empty').prop('hidden', solicitudes.length > 0);
  solicitudes.forEach((solicitud) => {
    const info = el('div').append(
      el('strong', '', solicitud.nombre),
      el('div', 'muted', solicitud.correo)
    );
    const aceptar = el('button', 'btn', 'Aceptar').attr('type', 'button').on('click', async () => {
      try {
        await api(`/viajes/${id}/solicitudes-union/${solicitud.id}/aceptar`, 'POST');
        notify('join-requests-msg', 'Solicitud aceptada.', true);
        await load();
      } catch (err) {
        notify('join-requests-msg', err.message);
      }
    });
    const rechazar = el('button', 'btn-ghost', 'Rechazar').attr('type', 'button').on('click', async () => {
      try {
        await api(`/viajes/${id}/solicitudes-union/${solicitud.id}`, 'DELETE');
        notify('join-requests-msg', 'Solicitud rechazada.', true);
        await load();
      } catch (err) {
        notify('join-requests-msg', err.message);
      }
    });
    list.append(el('li').append(info, el('div', 'person').append(aceptar, rechazar)));
  });
}

async function loadJoinRequests() {
  try {
    const solicitudes = await api(`/viajes/${id}/solicitudes-union`);
    renderJoinRequests(solicitudes);
  } catch (err) {
    notify('join-requests-msg', err.message);
  }
}

$('#btn-select-all-exp').on('click', () => {
  $('.exp-part-chk').prop('checked', true);
});

$('#expense-form').on('submit', async (e) => {
  e.preventDefault();
  const raw = form(e.target);
  const seleccionados = $('.exp-part-chk:checked')
    .map((_, chk) => Number($(chk).val()))
    .get()
    .filter((n) => Number.isInteger(n) && n > 0);

  const payload = {
    descripcion: raw.descripcion,
    monto: raw.monto,
    categoria: raw.categoria,
    fecha: raw.fecha,
    pagado_por: Number(raw.pagado_por),
    participantes: seleccionados,
  };

  try {
    const resultado = await api(`/viajes/${id}/gastos`, 'POST', payload);
    e.target.reset();
    $('.exp-part-chk').prop('checked', true);
    notify('expenses-msg', resultado.alerta_presupuesto || 'Gasto registrado.', !resultado.alerta_presupuesto);
    await Promise.all([loadExpenses(), loadBalances()]);
  } catch (err) {
    notify('expenses-msg', err.message);
  }
});

$('#btn-refresh-balances').on('click', async () => {
  notify('balances-msg', '');
  await loadBalances();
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
