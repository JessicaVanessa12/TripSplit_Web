// Lógica de negocio de equipaje dentro de un viaje (HU-13).
import * as equipajeDataSource from '../dataSources/equipajeDataSource';
import ErrorServicio from './errorServicio';
import type ItemEquipaje from '../models/itemEquipaje';
import type { DatosCrearEquipaje } from '../types/datos';

export function listar(viajeId: string): Promise<ItemEquipaje[]> {
  return equipajeDataSource.listarPorViaje(viajeId);
}

export async function crear(viajeId: string, datos: DatosCrearEquipaje, usuarioId: number): Promise<ItemEquipaje> {
  if (datos.asignado_a !== null) {
    const participa = await equipajeDataSource.usuarioParticipaEnViaje(viajeId, datos.asignado_a);
    if (!participa) {
      throw new ErrorServicio(400, 'La persona asignada debe participar en el viaje.');
    }
  }
  return equipajeDataSource.crear(viajeId, datos, usuarioId);
}

export async function actualizarListo(viajeId: string, itemId: string, listo: boolean): Promise<ItemEquipaje> {
  const actualizado = await equipajeDataSource.actualizarListo(viajeId, itemId, listo);
  if (!actualizado) {
    throw new ErrorServicio(404, 'Ítem de equipaje no encontrado');
  }
  return actualizado;
}

export async function eliminar(viajeId: string, itemId: string): Promise<void> {
  const borrado = await equipajeDataSource.eliminar(viajeId, itemId);
  if (!borrado) {
    throw new ErrorServicio(404, 'Ítem de equipaje no encontrado');
  }
}
