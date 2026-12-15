// Resumen del presupuesto del viaje (HU-14): cuánto se lleva gastado, cuánto queda y en qué categorías.
// Las sumas se hacen en centavos (enteros) para que no haya errores de decimales.
import * as gastoDataSource from '../dataSources/gastoDataSource';
import * as viajeDataSource from '../dataSources/viajeDataSource';
import ErrorServicio from './errorServicio';
import { CATEGORIAS } from '../models/gasto';
import type { Categoria } from '../models/gasto';
import type { Presupuesto } from '../models/presupuesto';

const centavos = (n: number): number => Math.round(n * 100);

export function calcularPresupuesto(
  presupuestoTotal: number,
  totales: { categoria: Categoria; total: number }[],
  cantidadParticipantes: number,
): Presupuesto {
  if (!Number.isSafeInteger(cantidadParticipantes) || cantidadParticipantes < 0) {
    throw new RangeError('La cantidad de participantes debe ser un entero no negativo.');
  }

  // siempre salen las 4 categorías en el mismo orden, aunque alguna no tenga gastos
  const porCategoria = CATEGORIAS.map((categoria) => ({
    categoria,
    centavos: totales.filter((t) => t.categoria === categoria).reduce((suma, t) => suma + centavos(t.total), 0),
  }));
  const gastado = porCategoria.reduce((suma, c) => suma + c.centavos, 0);
  const total = centavos(presupuestoTotal);

  // con presupuesto en 0 no se puede dividir: si ya se gastó algo se considera 100%
  const porcentaje = total === 0 ? (gastado > 0 ? 100 : 0) : Math.round((gastado / total) * 1000) / 10;
  const cuotaPorPersona = cantidadParticipantes === 0 ? null : Math.round(total / cantidadParticipantes) / 100;
  const gastadoPorPersona = cantidadParticipantes === 0 ? null : Math.round(gastado / cantidadParticipantes) / 100;
  const excedido = gastado > total;
  const estado = excedido ? 'excedido' : porcentaje >= 80 ? 'alerta' : 'normal';

  return {
    total: total / 100,
    gastado: gastado / 100,
    restante: (total - gastado) / 100,
    porcentaje,
    excedido,
    cantidad_participantes: cantidadParticipantes,
    cuota_por_persona: cuotaPorPersona,
    gastado_por_persona: gastadoPorPersona,
    estado,
    por_categoria: porCategoria.map((c) => ({ categoria: c.categoria, total: c.centavos / 100 })),
  };
}

export async function obtener(viajeId: string): Promise<Presupuesto> {
  const viaje = await viajeDataSource.buscarPorId(viajeId);
  if (!viaje) throw new ErrorServicio(404, 'Viaje no encontrado');
  const [totales, participantes] = await Promise.all([
    gastoDataSource.totalesPorCategoria(viajeId),
    viajeDataSource.participantes(viajeId),
  ]);
  return calcularPresupuesto(viaje.presupuesto_total, totales, participantes.length);
}
