import { api, session } from './api.js';
import { cargarMarcoViaje } from './trip-shell.js';
import { el, money, notify } from './ui.js';

const viajeId = new URLSearchParams(location.search).get('id');
const idValido = /^[1-9]\d*$/.test(viajeId || '');

$('#payment-form').on('submit', async (event) => {
  event.preventDefault();
  const recipientId = Number($('#payment-recipient').val());
  const amount = Number($('#payment-amount').val());
  const submit = $('#payment-submit').prop('disabled', true);
  try {
    await api(`/viajes/${viajeId}/pagos`, 'POST', { a_usuario_id: recipientId, monto: amount });
    event.currentTarget.reset();
    notify('payment-msg', 'Pago registrado; los saldos se actualizaron.', true);
    await cargarSaldos(viajeId, session.get()?.user?.id);
  } catch (error) {
    notify('payment-msg', error.message);
  } finally {
    submit.prop('disabled', false);
  }
});

if (!idValido) {
  location.href = 'trips.html';
} else {
  const viaje = await cargarMarcoViaje(viajeId, 'balances', 'page-msg');
  if (viaje) {
    const usuarioId = session.get()?.user?.id;
    document.title = `Balances · ${viaje.nombre} · TripSplit`;
    $('#page-title').text('Balances y transferencias');
    $('#page-context').text(`${viaje.nombre} · ${viaje.destino}`);
    const destinatario = $('#payment-recipient').empty();
    viaje.participantes
      .filter((persona) => persona.id !== usuarioId)
      .forEach((persona) => destinatario.append(el('option', '', persona.nombre).val(String(persona.id))));
    if (!viaje.participantes.some((persona) => persona.id !== usuarioId)) {
      $('#payment-form').prop('hidden', true);
    }

    await cargarSaldos(viajeId, usuarioId);
  }
}

async function cargarSaldos(viajeId, usuarioId) {
  try {
    const datos = await api(`/viajes/${viajeId}/saldos`);
    const saldos = Array.isArray(datos.saldos) ? datos.saldos : [];
    const transferencias = Array.isArray(datos.transferencias) ? datos.transferencias : [];

    const listaSaldos = $('#balances-list').empty();
    saldos.forEach((saldo) => {
      const neto = Number(saldo.neto);
      const estado = neto > 0.009
        ? `Le deben ${money(neto)}`
        : neto < -0.009
          ? `Debe ${money(Math.abs(neto))}`
          : 'A mano';
      listaSaldos.append(el('li').append(
        el('div').append(
          el('strong', '', saldo.nombre),
          el('div', 'muted', `Pagó ${money(saldo.pagado)} · Le corresponde ${money(saldo.debe)}`),
        ),
        el('span', 'badge', estado),
      ));
    });
    $('#balances-empty').prop('hidden', saldos.some((saldo) => Math.abs(Number(saldo.neto)) > 0.009));

    const listaTransferencias = $('#transfers-list').empty();
    transferencias.forEach((transferencia) => {
      const acciones = el('div', 'person');
      acciones.append(el('strong', '', money(transferencia.monto)));
      if (transferencia.de?.id === usuarioId) {
        acciones.append(el('button', 'btn-ghost', 'Registrar pago')
          .attr('type', 'button')
          .on('click', () => {
            $('#payment-recipient').val(String(transferencia.a.id));
            $('#payment-amount').val(Number(transferencia.monto).toFixed(2));
            document.getElementById('payment-heading').scrollIntoView({ behavior: 'smooth' });
          }));
      }
      listaTransferencias.append(el('li').append(
        el('span', '', `${transferencia.de?.nombre || 'Integrante'} → ${transferencia.a?.nombre || 'Integrante'}`),
        acciones,
      ));
    });
    $('#transfers-empty').prop('hidden', transferencias.length > 0);
  } catch (error) {
    notify('page-msg', error.message);
  }
}

