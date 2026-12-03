import { api } from './api.js';
import { el, form, notify, money, requireSession, tripStatus } from './ui.js';

const user = requireSession();
let trips = [];
let filter = 'all';

const statusLabel = {
  ongoing: 'En curso',
  upcoming: 'Próximo',
  past: 'Pasado',
};

function card(t, i) {
  const rol = t.rol === 'organizador';
  const estado = tripStatus(t);
  const cover = el('div', 'trip-cover v' + (i % 4))
    .append(
      el('span', 'badge', statusLabel[estado] || estado),
      el('span', 'badge ' + (rol ? 'badge-org' : ''), rol ? 'Organizador' : 'Participante')
    );
  // La barra de avance de gastos se completa cuando se cargan los gastos del viaje.
  const bar = el('div', 'progress').append(el('i'));
  const body = el('div', 'trip-body')
    .append(
      el('h3', '', t.nombre),
      el('p', 'muted', `${t.destino} · ${t.fecha_inicio} al ${t.fecha_fin}`),
      el('p', '', 'Presupuesto: ' + money(t.presupuesto_total)),
      bar,
      el('span', 'muted', 'Ver detalles del viaje →')
    );
  return el('button', 'card trip-card').attr('type', 'button').append(cover, body)
    .on('click', () => { location.href = 'trip.html?id=' + t.id; });
}

function render() {
  const list = $('#trip-list').empty();
  const shown = trips.filter((t) => filter === 'all' || tripStatus(t) === filter);
  $('#empty').prop('hidden', shown.length > 0);
  shown.forEach((t, i) => list.append(card(t, i)));
  $('#stat-active').text(trips.filter((t) => tripStatus(t) !== 'past').length);
  $('#stat-total').text(trips.length);
  $('#stat-budget').text(money(trips.reduce((s, t) => s + Number(t.presupuesto_total), 0)));
}

async function load() {
  try {
    trips = await api('/viajes');
    render();
  } catch (err) {
    notify('trips-msg', err.message);
  }
}

$('#greeting').text(`¡Hola, ${user.nombre.split(' ')[0]}! ¿Listo para tu próxima aventura?`);
$('.chip').on('click', function () {
  filter = $(this).data('filter');
  $('.chip').removeClass('active');
  $(this).addClass('active');
  render();
});
$('#btn-new').on('click', () => { $('#new-trip').prop('hidden', (i, oculto) => !oculto); });
$('#btn-cancel').on('click', () => { $('#new-trip').prop('hidden', true); });
$('#trip-form').on('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/viajes', 'POST', form(e.target));
    e.target.reset();
    $('#new-trip').prop('hidden', true);
    notify('form-msg', '');
    load();
  } catch (err) {
    notify('form-msg', err.message);
  }
});
load();
