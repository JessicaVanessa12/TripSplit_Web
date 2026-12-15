// Lógica de negocio de actividades del itinerario (HU-07 y HU-09).
import * as actividadDataSource from '../dataSources/actividadDataSource';
import ErrorServicio from './errorServicio';
import type Actividad from '../models/actividad';
import type { DatosActividad } from '../types/datos';

async function validarFechaEnViaje(viajeId: string, fecha: string): Promise<void> {
  const rango = await actividadDataSource.obtenerRangoViaje(viajeId);
  if (!rango) throw new ErrorServicio(404, 'Viaje no encontrado');
  if (fecha < rango.fecha_inicio || fecha > rango.fecha_fin) {
    throw new ErrorServicio(
      400,
      `La fecha de la actividad debe estar entre ${rango.fecha_inicio} y ${rango.fecha_fin}.`
    );
  }
}

async function validarResponsable(viajeId: string, responsableId: number | null): Promise<void> {
  if (responsableId !== null && !await actividadDataSource.usuarioParticipaEnViaje(viajeId, responsableId)) {
    throw new ErrorServicio(400, 'La persona responsable debe participar en el viaje.');
  }
}

export function listar(viajeId: string): Promise<Actividad[]> {
  return actividadDataSource.listarPorViaje(viajeId);
}

export async function crear(viajeId: string, datos: DatosActividad, usuarioId: number): Promise<Actividad> {
  await validarFechaEnViaje(viajeId, datos.fecha);
  await validarResponsable(viajeId, datos.responsable_id);
  return actividadDataSource.crear(viajeId, datos, usuarioId);
}

export async function editar(viajeId: string, actividadId: string, datos: DatosActividad): Promise<Actividad> {
  await validarFechaEnViaje(viajeId, datos.fecha);
  await validarResponsable(viajeId, datos.responsable_id);
  const actualizada = await actividadDataSource.actualizar(viajeId, actividadId, datos);
  if (!actualizada) throw new ErrorServicio(404, 'Actividad no encontrada');
  return actualizada;
}

export async function eliminar(viajeId: string, actividadId: string): Promise<void> {
  const borrada = await actividadDataSource.eliminar(viajeId, actividadId);
  if (!borrada) throw new ErrorServicio(404, 'Actividad no encontrada');
}
