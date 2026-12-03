// Fuente de datos de actividades: concentra todo el SQL de actividades y consulta el rango del viaje.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import Actividad from '../models/actividad';
import type { DatosActividad } from '../types/datos';

const CAMPOS = 'id, titulo, descripcion, lugar, DATE_FORMAT(fecha, "%Y-%m-%d") AS fecha, TIME_FORMAT(hora, "%H:%i") AS hora, creado_por';

export async function obtenerRangoViaje(viajeId: string): Promise<{ fecha_inicio: string; fecha_fin: string } | null> {
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT DATE_FORMAT(fecha_inicio, "%Y-%m-%d") AS fecha_inicio, DATE_FORMAT(fecha_fin, "%Y-%m-%d") AS fecha_fin FROM viajes WHERE id = ?',
    [viajeId]
  );
  const fila = rows[0];
  if (!fila) return null;
  return { fecha_inicio: String(fila.fecha_inicio), fecha_fin: String(fila.fecha_fin) };
}

export async function listarPorViaje(viajeId: string): Promise<Actividad[]> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT ${CAMPOS} FROM actividades WHERE viaje_id = ? ORDER BY fecha ASC, hora ASC, id ASC`,
    [viajeId]
  );
  return rows.map((r) => new Actividad({
    id: Number(r.id),
    titulo: String(r.titulo),
    descripcion: r.descripcion === null ? null : String(r.descripcion),
    lugar: r.lugar === null ? null : String(r.lugar),
    fecha: String(r.fecha),
    hora: String(r.hora),
    creado_por: Number(r.creado_por),
  }));
}

export async function buscarPorIdYViaje(viajeId: string, actividadId: string): Promise<Actividad | null> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT ${CAMPOS} FROM actividades WHERE id = ? AND viaje_id = ?`,
    [actividadId, viajeId]
  );
  const r = rows[0];
  if (!r) return null;
  return new Actividad({
    id: Number(r.id),
    titulo: String(r.titulo),
    descripcion: r.descripcion === null ? null : String(r.descripcion),
    lugar: r.lugar === null ? null : String(r.lugar),
    fecha: String(r.fecha),
    hora: String(r.hora),
    creado_por: Number(r.creado_por),
  });
}

export async function crear(viajeId: string, datos: DatosActividad, creadoPor: number): Promise<Actividad> {
  const [res] = await db.execute<ResultSetHeader>(
    'INSERT INTO actividades (viaje_id, titulo, descripcion, lugar, fecha, hora, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [viajeId, datos.titulo, datos.descripcion, datos.lugar, datos.fecha, datos.hora, creadoPor]
  );
  const creada = await buscarPorIdYViaje(viajeId, String(res.insertId));
  if (!creada) throw new Error('No se pudo recuperar la actividad creada.');
  return creada;
}

export async function actualizar(viajeId: string, actividadId: string, datos: DatosActividad): Promise<Actividad | null> {
  const [res] = await db.execute<ResultSetHeader>(
    'UPDATE actividades SET titulo = ?, descripcion = ?, lugar = ?, fecha = ?, hora = ? WHERE id = ? AND viaje_id = ?',
    [datos.titulo, datos.descripcion, datos.lugar, datos.fecha, datos.hora, actividadId, viajeId]
  );
  if (res.affectedRows === 0) return null;
  return buscarPorIdYViaje(viajeId, actividadId);
}

export async function eliminar(viajeId: string, actividadId: string): Promise<boolean> {
  const [res] = await db.execute<ResultSetHeader>(
    'DELETE FROM actividades WHERE id = ? AND viaje_id = ?',
    [actividadId, viajeId]
  );
  return res.affectedRows > 0;
}
