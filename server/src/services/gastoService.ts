// Lógica de gastos compartidos. El controlador solo recibe y responde,
// y las consultas a la base de datos están en gastoDataSource.
import * as gastoDataSource from '../dataSources/gastoDataSource';
import * as viajeDataSource from '../dataSources/viajeDataSource';
import ErrorServicio from './errorServicio';
import type Gasto from '../models/gasto';
import type { Presupuesto } from '../models/presupuesto';
import type { Rol } from '../models/viaje';
import type { DatosGasto } from '../types/datos';
import * as presupuestoService from './presupuestoService';

// Divide el monto en partes iguales trabajando en centavos, para que no haya errores de decimales.
// Lo que sobra de la división se le suma a la primera persona, así la suma de las partes es exactamente el monto.
export function repartirEnPartesIguales(monto: number, ids: number[]): { usuario_id: number; monto: number }[] {
  const centavos = Math.round(monto * 100);
  const base = Math.floor(centavos / ids.length);
  const sobrante = centavos - base * ids.length;
  return ids.map((id, i) => ({ usuario_id: id, monto: (i === 0 ? base + sobrante : base) / 100 }));
}

export async function crear(viajeId: string, datos: DatosGasto): Promise<Gasto> {
  // solo se pueden usar personas que participan en este viaje
  const miembros = new Set((await viajeDataSource.participantes(viajeId)).map((p) => p.id));
  if (!miembros.has(datos.pagado_por)) throw new ErrorServicio(400, 'Quien pagó el gasto debe participar en el viaje.');
  if (!datos.participantes.every((id) => miembros.has(id)))
    throw new ErrorServicio(400, 'Todas las personas entre quienes se divide el gasto deben participar en el viaje.');

  const partes = repartirEnPartesIguales(datos.monto, datos.participantes);
  const id = await gastoDataSource.crear(viajeId, datos, partes);
  // el gasto se acaba de guardar, por eso siempre existe
  return (await gastoDataSource.buscarPorId(viajeId, id))!;
}

export async function crearConResumenPresupuesto(
  viajeId: string,
  datos: DatosGasto,
): Promise<{ gasto: Gasto; presupuesto: Presupuesto; alerta_presupuesto: string | null }> {
  const gasto = await crear(viajeId, datos);
  const presupuesto = await presupuestoService.obtener(viajeId);
  const alertaPresupuesto = presupuesto.estado === 'excedido'
    ? 'El gasto registrado supera el presupuesto total del viaje.'
    : presupuesto.estado === 'alerta'
      ? 'El gasto registrado alcanzó el 80% del presupuesto total del viaje.'
      : null;
  return {
    gasto,
    presupuesto,
    alerta_presupuesto: alertaPresupuesto,
  };
}

export function listar(viajeId: string): Promise<Gasto[]> {
  return gastoDataSource.listar(viajeId);
}

// Lo puede borrar quien lo pagó o el organizador del viaje
export async function eliminar(viajeId: string, gastoId: string, usuario: { id: number; rol: Rol }): Promise<void> {
  const gasto = await gastoDataSource.buscarPorId(viajeId, gastoId);
  if (!gasto) throw new ErrorServicio(404, 'Gasto no encontrado');
  if (gasto.pagado_por.id !== usuario.id && usuario.rol !== 'organizador')
    throw new ErrorServicio(403, 'Solo quien pagó el gasto o el organizador puede eliminarlo.');
  await gastoDataSource.eliminar(gastoId);
}
