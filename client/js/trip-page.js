import { api } from './api.js';
import { el, form, notify, money, avatar, requireSession } from './ui.js';

requireSession();
const id = new URLSearchParams(location.search).get('id');
if (!/^[1-9]\d*$/.test(id || '')) location.href = 'trips.html';

async function load() {
  let t;
  try { t = await api('/viajes/' + id); } catch (err) { notify('trip-msg', err.message); setTimeout(() => { location.href = 'trips.html'; }, 1500); return; }
  const org = t.rol === 'organizador';
  document.title = t.nombre + ' · TripSplit';
  $('#t-name').text(t.nombre);
  $('#t-dest').text(t.destino);
  $('#t-dates').text(`${t.fecha_inicio} to ${t.fecha_fin}`);
  $('#t-budget').text(money(t.presupuesto_total));
  $('#t-role').text(org ? 'Organizer' : 'Participant');
  $('#t-code').text(t.codigo_invitacion);
  $('#t-count').text(t.participantes.length + ' travelers');
  $('#t-faces').empty().append(...t.participantes.map((p) => avatar(p.nombre)));
  $('#add-form').prop('hidden', !org);

  const ul = $('#people').empty();
  t.participantes.forEach((p) => {
    const esOrganizador = p.rol === 'organizador';
    const info = el('div').append(el('strong', '', p.nombre), el('div', 'muted', p.correo));
    const who = el('div', 'person').append(avatar(p.nombre), info);
    const right = el('div', 'person').append(el('span', 'badge ' + (esOrganizador ? 'badge-org' : ''), esOrganizador ? 'Organizer' : 'Participant'));
    if (org && !esOrganizador) {
      const b = el('button', 'btn-ghost', 'Remove').attr('type', 'button').on('click', async () => {
        try { await api(`/viajes/${id}/participantes/${p.id}`, 'DELETE'); load(); } catch (e) { notify('people-msg', e.message); }
      });
      right.append(b);
    }
    ul.append(el('li').append(who, right));
  });
}

$('#add-form').on('submit', async (e) => {
  e.preventDefault();
  try { await api(`/viajes/${id}/participantes`, 'POST', form(e.target)); e.target.reset(); notify('people-msg', 'Participant added.', true); load(); }
  catch (err) { notify('people-msg', err.message); }
});
load();

