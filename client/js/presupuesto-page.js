import { api } from './api.js';
import { cargarMarcoViaje } from './trip-shell.js';
import { el, money, notify } from './ui.js';

const viajeId = new URLSearchParams(location.search).get('id');

if (!/^[1-9]\d*$/.test(viajeId || '')) {
  location.href = 'trips.html';
} else {
  const viaje = await cargarMarcoViaje(viajeId, 'budget', 'page-msg');
  if (viaje) {
    document.title = `Presupuesto · ${viaje.nombre} · TripSplit`;
    $('#page-title').text('Presupuesto del viaje');
    $('#page-context').text(`${viaje.nombre} · ${viaje.destino}`);
    try {
      const datos = await api(`/viajes/${viajeId}/presupuesto`);
      $('#budget-total').text(money(datos.total));
      $('#budget-spent').text(money(datos.gastado));
      $('#budget-remaining').text(money(datos.restante));
      const importePorPersona = (importe) => importe === null ? 'No disponible' : money(importe);
      $('#budget-per-person').text(importePorPersona(datos.cuota_por_persona));
      $('#budget-spent-per-person').text(importePorPersona(datos.gastado_por_persona));
      $('#budget-participant-count').text(datos.cantidad_participantes === 0
        ? 'No hay participantes para calcular cuotas.'
        : `Cuotas calculadas entre ${datos.cantidad_participantes} ${datos.cantidad_participantes === 1 ? 'participante' : 'participantes'}.`);
      $('#budget-percent').text(`${datos.porcentaje}% del presupuesto utilizado`);
      $('#budget-progress')
        .css('width', `${Math.min(100, Math.max(0, Number(datos.porcentaje)))}%`)
        .closest('[role="progressbar"]')
        .attr('aria-valuenow', String(Math.min(100, Math.max(0, Number(datos.porcentaje)))));

      const mensajesEstado = {
        alerta: 'Has utilizado el 80% o más del presupuesto del viaje.',
        excedido: 'El gasto total supera el presupuesto del viaje.',
      };
      if (datos.estado !== 'normal') {
        const mensaje = mensajesEstado[datos.estado];
        if (!mensaje) throw new Error('El servidor devolvió un estado de presupuesto desconocido.');
        notify('budget-alert', mensaje);
        $('#budget-alert')
          .addClass(datos.estado === 'alerta' ? 'budget-warning' : 'budget-exceeded')
          .prop('hidden', false);
      }

      const categorias = $('#budget-categories').empty();
      datos.por_categoria.forEach((categoria) => {
        categorias.append(el('li').append(
          el('span', '', categoria.categoria),
          el('strong', '', money(categoria.total)),
        ));
      });
    } catch (error) {
      notify('page-msg', error.message);
    }
  }
}
