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
      $('#budget-percent').text(`${datos.porcentaje}% del presupuesto utilizado`);
      $('#budget-progress')
        .css('width', `${Math.min(100, Math.max(0, Number(datos.porcentaje)))}%`)
        .closest('[role="progressbar"]')
        .attr('aria-valuenow', String(Math.min(100, Math.max(0, Number(datos.porcentaje)))));

      if (datos.excedido) {
        notify('budget-alert', 'El gasto total supera el presupuesto del viaje.');
        $('#budget-alert').prop('hidden', false);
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
