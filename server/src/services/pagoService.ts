// Lógica de los pagos de liquidación (HU-12): una persona le paga a otra para saldar lo que debe.
// Quien paga siempre es el usuario con sesión, nunca lo que venga en el cuerpo de la petición.
import * as pagoDataSource from '../dataSources/pagoDataSource';
import * as viajeDataSource from '../dataSources/viajeDataSource';
import * as saldoService from './saldoService';
import ErrorServicio from './errorServicio';
import type { DatosNuevoPago } from '../types/datos';

export interface PagoRegistrado { id: number; de_usuario_id: number; a_usuario_id: number; monto: number; fecha: string }

const centavos = (n: number): number => Math.round(n * 100);

export async function registrar(viajeId: string, deUsuarioId: number, datos: DatosNuevoPago): Promise<PagoRegistrado> {
  if (datos.a_usuario_id === deUsuarioId) throw new ErrorServicio(400, 'No puedes registrar un pago a ti mismo.');
  const miembros = (await viajeDataSource.participantes(viajeId)).map((p) => p.id);
  if (!miembros.includes(datos.a_usuario_id)) throw new ErrorServicio(400, 'La persona que recibe el pago debe participar en el viaje.');

  const id = await pagoDataSource.crearConBloqueo(viajeId, { de: deUsuarioId, a: datos.a_usuario_id, monto: datos.monto }, async () => {
    const { saldos } = await saldoService.obtenerSaldos(viajeId);
    const netoDe = (id: number) => centavos(saldos.find((s) => s.usuario_id === id)?.neto ?? 0);
    // lo máximo que se puede pagar es lo que yo debo y también lo que a la otra persona le deben
    const maximo = Math.min(-netoDe(deUsuarioId), netoDe(datos.a_usuario_id));
    if (maximo <= 0) throw new ErrorServicio(400, 'No hay saldo pendiente entre ustedes para registrar este pago.');
    if (centavos(datos.monto) > maximo)
      throw new ErrorServicio(400, `El pago no puede ser mayor a lo que se debe: máximo $${(maximo / 100).toFixed(2)}.`);
  });

  // el pago se acaba de guardar, por eso siempre existe
  const pago = (await pagoDataSource.buscarPorId(viajeId, id))!;
  return { id: pago.id, de_usuario_id: pago.de.id, a_usuario_id: pago.a.id, monto: pago.monto, fecha: pago.fecha };
}
