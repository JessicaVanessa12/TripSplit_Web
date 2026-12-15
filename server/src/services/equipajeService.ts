// Lógica de negocio de equipaje dentro de un viaje (HU-13).
import * as equipajeDataSource from '../dataSources/equipajeDataSource';
import ErrorServicio from './errorServicio';
import type ItemEquipaje from '../models/itemEquipaje';
import type { DatosCrearEquipaje, ResumenEquipaje } from '../types/datos';

export function listar(viajeId: string): Promise<ItemEquipaje[]> {
  return equipajeDataSource.listarPorViaje(viajeId);
}

export function obtenerResumen(viajeId: string): Promise<ResumenEquipaje> {
  return equipajeDataSource.obtenerResumen(viajeId);
}

async function validarAsignacion(viajeId: string, usuarioId: number | null): Promise<void> {
  if (usuarioId !== null && !await equipajeDataSource.usuarioParticipaEnViaje(viajeId, usuarioId)) {
    throw new ErrorServicio(400, 'La persona asignada debe participar en el viaje.');
  }
}

export async function crear(viajeId: string, datos: DatosCrearEquipaje, usuarioId: number): Promise<ItemEquipaje> {
  const asignadoA = datos.asignado_a ?? (datos.tipo === 'personal' ? usuarioId : null);
  await validarAsignacion(viajeId, asignadoA);
  return equipajeDataSource.crear(viajeId, { ...datos, asignado_a: asignadoA }, usuarioId);
}

export async function actualizar(viajeId: string, itemId: string, datos: DatosCrearEquipaje): Promise<ItemEquipaje> {
  const existente = await equipajeDataSource.buscarPorIdYViaje(viajeId, itemId);
  if (!existente) throw new ErrorServicio(404, 'Ítem de equipaje no encontrado');

  const asignadoA = datos.asignado_a ?? (datos.tipo === 'personal' ? existente.creado_por : null);
  await validarAsignacion(viajeId, asignadoA);
  const actualizado = await equipajeDataSource.actualizar(viajeId, itemId, { ...datos, asignado_a: asignadoA });
  if (!actualizado) throw new ErrorServicio(404, 'Ítem de equipaje no encontrado');
  return actualizado;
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
