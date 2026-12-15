// Fuente de datos de actividades: concentra todo el SQL de actividades y consulta el rango del viaje.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import { fechaValida, idValido, textoValido } from './guardas';
import Actividad from '../models/actividad';
import type { DatosActividad } from '../types/datos';

const CAMPOS = 'id, titulo, descripcion, lugar, DATE_FORMAT(fecha, "%Y-%m-%d") AS fecha, TIME_FORMAT(hora, "%H:%i") AS hora, creado_por';

function validarId(valor: unknown, campo: string): void {
  if (!idValido(valor)) throw new Error(`Identificador inválido: ${campo}.`);
}

function validarDatos(datos: DatosActividad): void {
  const descripcionValida = datos.descripcion === null || textoValido(datos.descripcion, 300);
  const lugarValido = datos.lugar === null || textoValido(datos.lugar, 150);
  if (
    !textoValido(datos.titulo, 150)
    || !descripcionValida
    || !lugarValido
    || !fechaValida(datos.fecha)
    || !/^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora)
  ) {
    throw new Error('Datos de actividad inválidos.');
  }
}

export async function obtenerRangoViaje(viajeId: string): Promise<{ fecha_inicio: string; fecha_fin: string } | null> {
  validarId(viajeId, 'viaje');
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT DATE_FORMAT(fecha_inicio, "%Y-%m-%d") AS fecha_inicio, DATE_FORMAT(fecha_fin, "%Y-%m-%d") AS fecha_fin FROM viajes WHERE id = ?',
    [viajeId]
  );
  const fila = rows[0];
  if (!fila) return null;
  if (!fechaValida(fila.fecha_inicio) || !fechaValida(fila.fecha_fin)) {
    throw new Error('El rango de fechas del viaje es inválido.');
  }
  return { fecha_inicio: fila.fecha_inicio, fecha_fin: fila.fecha_fin };
}

export async function listarPorViaje(viajeId: string): Promise<Actividad[]> {
  validarId(viajeId, 'viaje');
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT ${CAMPOS} FROM actividades WHERE viaje_id = ? ORDER BY fecha ASC, hora ASC, id ASC`,
    [viajeId]
  );
  return rows.map((fila) => Actividad.desdeFila(fila));
}

export async function buscarPorIdYViaje(viajeId: string, actividadId: string): Promise<Actividad | null> {
  validarId(viajeId, 'viaje');
  validarId(actividadId, 'actividad');
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT ${CAMPOS} FROM actividades WHERE id = ? AND viaje_id = ?`,
    [actividadId, viajeId]
  );
  const r = rows[0];
  if (!r) return null;
  return Actividad.desdeFila(r);
}

export async function crear(viajeId: string, datos: DatosActividad, creadoPor: number): Promise<Actividad> {
  validarId(viajeId, 'viaje');
  validarId(creadoPor, 'creador');
  validarDatos(datos);
  const [res] = await db.execute<ResultSetHeader>(
    'INSERT INTO actividades (viaje_id, titulo, descripcion, lugar, fecha, hora, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [viajeId, datos.titulo, datos.descripcion, datos.lugar, datos.fecha, datos.hora, creadoPor]
  );
  const creada = await buscarPorIdYViaje(viajeId, String(res.insertId));
  if (!creada) throw new Error('No se pudo recuperar la actividad creada.');
  return creada;
}

export async function actualizar(viajeId: string, actividadId: string, datos: DatosActividad): Promise<Actividad | null> {
  validarId(viajeId, 'viaje');
  validarId(actividadId, 'actividad');
  validarDatos(datos);
  const [res] = await db.execute<ResultSetHeader>(
    'UPDATE actividades SET titulo = ?, descripcion = ?, lugar = ?, fecha = ?, hora = ? WHERE id = ? AND viaje_id = ?',
    [datos.titulo, datos.descripcion, datos.lugar, datos.fecha, datos.hora, actividadId, viajeId]
  );
  if (res.affectedRows === 0) return null;
  return buscarPorIdYViaje(viajeId, actividadId);
}

export async function eliminar(viajeId: string, actividadId: string): Promise<boolean> {
  validarId(viajeId, 'viaje');
  validarId(actividadId, 'actividad');
  const [res] = await db.execute<ResultSetHeader>(
    'DELETE FROM actividades WHERE id = ? AND viaje_id = ?',
    [actividadId, viajeId]
  );
  return res.affectedRows > 0;
}
