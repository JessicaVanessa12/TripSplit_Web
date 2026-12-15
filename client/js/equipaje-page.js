import { api } from './api.js';
import { cargarMarcoViaje } from './trip-shell.js';
import { el, form, notify } from './ui.js';

const viajeId = new URLSearchParams(location.search).get('id');
let viaje = null;
let articulos = [];
let articuloEditando = null;

function actualizarCampoAsignacion() {
  const personal = $('#luggage-type').val() === 'personal';
  $('#luggage-assignee-field').prop('hidden', personal);
  $('#luggage-personal-note').prop('hidden', !personal);
}

function categoriasDisponibles() {
  const categoriaSelect = $('#luggage-category-filter');
  const anterior = categoriaSelect.val();
  const categorias = [...new Set(articulos.map((articulo) => articulo.categoria))].sort((a, b) => a.localeCompare(b));
  categoriaSelect.empty().append(el('option', '', 'Todas las categorías').val('todas'));
  categorias.forEach((categoria) => categoriaSelect.append(el('option', '', categoria).val(categoria)));
  categoriaSelect.val(categorias.includes(anterior) ? anterior : 'todas');
}

function filtrarArticulos() {
  const busqueda = String($('#luggage-search').val() || '').trim().toLocaleLowerCase();
  const estado = $('#luggage-status-filter').val();
  const categoria = $('#luggage-category-filter').val();

  return articulos.filter((articulo) => {
    const texto = [
      articulo.nombre,
      articulo.categoria,
      articulo.tipo,
      articulo.prioridad,
      articulo.asignado_a?.nombre || '',
    ].join(' ').toLocaleLowerCase();
    if (busqueda && !texto.includes(busqueda)) return false;
    if (estado === 'listos' && !articulo.listo) return false;
    if (estado === 'pendientes' && articulo.listo) return false;
    if (categoria !== 'todas' && articulo.categoria !== categoria) return false;
    return true;
  });
}

function renderizarLista(items, tipo, listaId, vacioId, contadorId) {
  const lista = $('#' + listaId).empty();
  const grupo = items.filter((articulo) => articulo.tipo === tipo);
  $('#' + contadorId).text(String(grupo.length));
  $('#' + vacioId).prop('hidden', grupo.length > 0);

  grupo.forEach((articulo) => {
    const checkbox = $('<input type="checkbox">')
      .prop('checked', Boolean(articulo.listo))
      .attr('aria-label', `${articulo.listo ? 'Desmarcar' : 'Marcar'} ${articulo.nombre} como listo`)
      .on('change', async (event) => {
        const estadoNuevo = Boolean(event.currentTarget.checked);
        $(event.currentTarget).prop('disabled', true);
        try {
          await api(`/viajes/${viajeId}/equipaje/${articulo.id}`, 'PATCH', { listo: estadoNuevo });
          await cargarEquipaje();
        } catch (error) {
          notify('page-msg', error.message);
          await cargarEquipaje();
        }
      });

    const nombre = el('strong', `luggage-item-name${articulo.listo ? ' is-ready' : ''}`, articulo.nombre);
    const datos = el('div', 'luggage-item-details').append(
      el('span', 'badge', articulo.categoria),
      el('span', `badge luggage-priority priority-${articulo.prioridad}`, `Prioridad ${articulo.prioridad}`),
      el('span', 'muted', articulo.asignado_a
        ? `A cargo de ${articulo.asignado_a.nombre}`
        : 'Sin asignar'),
    );
    const contenido = el('div', 'luggage-item-content').append(
      el('label', 'luggage-check').append(checkbox, nombre),
      datos,
    );

    const editar = el('button', 'btn-ghost', 'Editar')
      .attr('type', 'button')
      .on('click', () => abrirEdicion(articulo));
    const eliminar = el('button', 'btn-ghost', 'Eliminar')
      .attr('type', 'button')
      .on('click', async () => {
        if (!window.confirm(`¿Eliminar «${articulo.nombre}» de la lista?`)) return;
        try {
          await api(`/viajes/${viajeId}/equipaje/${articulo.id}`, 'DELETE');
          if (articuloEditando === articulo.id) cerrarFormulario();
          if (await cargarEquipaje()) notify('page-msg', 'Artículo eliminado.', true);
        } catch (error) {
          notify('page-msg', error.message);
        }
      });
    const acciones = el('div', 'luggage-item-actions').append(
      el('span', `badge ${articulo.listo ? 'badge-ok' : ''}`, articulo.listo ? 'Listo' : 'Pendiente'),
      editar,
      eliminar,
    );

    lista.append(el('li', 'luggage-item').append(contenido, acciones));
  });
}

function renderizarArticulos() {
  const filtrados = filtrarArticulos();
  $('#luggage-filter-count').text(`Mostrando ${filtrados.length} de ${articulos.length} artículos`);
  renderizarLista(filtrados, 'compartido', 'shared-luggage-list', 'shared-luggage-empty', 'shared-luggage-count');
  renderizarLista(filtrados, 'personal', 'personal-luggage-list', 'personal-luggage-empty', 'personal-luggage-count');
}

function renderizarResumen(resumen) {
  const total = Number(resumen.total);
  const listos = Number(resumen.listos);
  const pendientes = Number(resumen.pendientes);
  const porcentaje = Math.min(100, Math.max(0, Number(resumen.porcentaje)));
  $('#luggage-ready-count').text(String(listos));
  $('#luggage-pending-count').text(String(pendientes));
  $('#luggage-progress-label').text(`${listos} de ${total} artículos listos · ${porcentaje}%`);
  $('#luggage-progress-bar').css('width', `${porcentaje}%`);
  $('#luggage-progress-bar').closest('[role="progressbar"]').attr('aria-valuenow', String(porcentaje));
}

async function cargarEquipaje() {
  try {
    const [lista, resumen] = await Promise.all([
      api(`/viajes/${viajeId}/equipaje`),
      api(`/viajes/${viajeId}/equipaje/resumen`),
    ]);
    if (!Array.isArray(lista)) throw new Error('No se pudo leer la lista de equipaje.');
    articulos = lista;
    categoriasDisponibles();
    renderizarResumen(resumen);
    renderizarArticulos();
    return true;
  } catch (error) {
    notify('page-msg', error.message);
    return false;
  }
}

function abrirFormulario() {
  articuloEditando = null;
  $('#luggage-form')[0].reset();
  $('#luggage-form-heading').text('Agregar artículo');
  $('#btn-save-luggage').text('Guardar artículo');
  actualizarCampoAsignacion();
  $('#luggage-form-panel').prop('hidden', false);
  notify('luggage-form-msg', '');
  document.getElementById('luggage-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#luggage-name').trigger('focus');
}

function cerrarFormulario() {
  articuloEditando = null;
  $('#luggage-form')[0].reset();
  $('#luggage-form-heading').text('Agregar artículo');
  $('#btn-save-luggage').text('Guardar artículo');
  $('#luggage-form-panel').prop('hidden', true);
  actualizarCampoAsignacion();
  notify('luggage-form-msg', '');
}

function abrirEdicion(articulo) {
  articuloEditando = articulo.id;
  $('#luggage-name').val(articulo.nombre);
  $('#luggage-type').val(articulo.tipo);
  $('#luggage-category').val(articulo.categoria);
  $('#luggage-priority').val(articulo.prioridad);
  $('#luggage-assignee').val(articulo.asignado_a ? String(articulo.asignado_a.id) : '');
  $('#luggage-form-heading').text('Editar artículo');
  $('#btn-save-luggage').text('Guardar cambios');
  actualizarCampoAsignacion();
  $('#luggage-form-panel').prop('hidden', false);
  notify('luggage-form-msg', '');
  document.getElementById('luggage-form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#btn-new-luggage').on('click', abrirFormulario);
$('#btn-close-luggage-form, #btn-cancel-luggage').on('click', cerrarFormulario);
$('#luggage-type').on('change', () => {
  if ($('#luggage-type').val() === 'personal' && articuloEditando === null) {
    $('#luggage-assignee').val('');
  }
  actualizarCampoAsignacion();
});
$('#luggage-search, #luggage-status-filter, #luggage-category-filter').on('input change', renderizarArticulos);

$('#luggage-form').on('submit', async (event) => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;

  const raw = form(event.currentTarget);
  const payload = {
    nombre: raw.nombre,
    tipo: raw.tipo,
    categoria: raw.categoria,
    prioridad: raw.prioridad,
    asignado_a: raw.asignado_a ? Number(raw.asignado_a) : null,
  };
  const boton = $('#btn-save-luggage').prop('disabled', true);
  try {
    const mensaje = articuloEditando !== null ? 'Artículo actualizado.' : 'Artículo agregado.';
    if (articuloEditando !== null) {
      await api(`/viajes/${viajeId}/equipaje/${articuloEditando}`, 'PUT', payload);
    } else {
      await api(`/viajes/${viajeId}/equipaje`, 'POST', payload);
    }
    cerrarFormulario();
    if (await cargarEquipaje()) notify('page-msg', mensaje, true);
  } catch (error) {
    notify('luggage-form-msg', error.message);
  } finally {
    boton.prop('disabled', false);
  }
});

if (!/^[1-9]\d*$/.test(viajeId || '')) {
  location.href = 'trips.html';
} else {
  viaje = await cargarMarcoViaje(viajeId, 'luggage', 'page-msg');
  if (viaje) {
    document.title = `Equipaje · ${viaje.nombre} · TripSplit`;
    $('#page-context').text(`${viaje.nombre} · ${viaje.destino}`);
    const asignado = $('#luggage-assignee').empty().append(el('option', '', 'Sin asignar').val(''));
    viaje.participantes.forEach((persona) => {
      asignado.append(el('option', '', persona.nombre).val(String(persona.id)));
    });
    await cargarEquipaje();
  }
}
