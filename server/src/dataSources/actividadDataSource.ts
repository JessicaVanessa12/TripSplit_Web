// Fuente de datos de actividades: concentra todo el SQL de actividades y consulta el rango del viaje.
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import db from '../config/db';
import { fechaValida, idValido, montoValido, textoValido } from './guardas';
import Actividad from '../models/actividad';
import type { DatosActividad } from '../types/datos';

const CONSULTA_BASE = `
  SELECT
    a.id,
    a.titulo,
    a.descripcion,
    a.lugar,
    a.categoria,
    DATE_FORMAT(a.fecha, "%Y-%m-%d") AS fecha,
    TIME_FORMAT(a.hora, "%H:%i") AS hora,
    TIME_FORMAT(a.hora_fin, "%H:%i") AS hora_fin,
    a.costo_estimado,
    a.responsable_id,
    u.nombre AS responsable_nombre,
    a.creado_por
  FROM actividades a
  LEFT JOIN usuarios u ON u.id = a.responsable_id
`;

function validarId(valor: unknown, campo: string): void {
  if (!idValido(valor)) throw new Error(`Identificador inválido: ${campo}.`);
}

function validarDatos(datos: DatosActividad): void {
  const descripcionValida = datos.descripcion === null || textoValido(datos.descripcion, 300);
  const lugarValido = datos.lugar === null || textoValido(datos.lugar, 150);
  const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora);
  const horaFinValida = datos.hora_fin === null
    || (/^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora_fin) && horaValida && datos.hora_fin > datos.hora);
  if (
    !textoValido(datos.titulo, 150)
    || !descripcionValida
    || !lugarValido
    || !textoValido(datos.categoria, 40)
    || !fechaValida(datos.fecha)
    || !horaValida
    || !horaFinValida
    || (datos.costo_estimado !== null && !montoValido(datos.costo_estimado))
    || (datos.responsable_id !== null && !idValido(datos.responsable_id))
  ) {
    throw new Error('Datos de actividad inválidos.');
  }
}

export async function usuarioParticipaEnViaje(viajeId: string, usuarioId: number): Promise<boolean> {
  validarId(viajeId, 'viaje');
  validarId(usuarioId, 'usuario');
  const [rows] = await db.execute<RowDataPacket[]>(
    'SELECT 1 FROM participantes_viaje WHERE viaje_id = ? AND usuario_id = ? LIMIT 1',
    [viajeId, usuarioId]
  );
  return rows.length > 0;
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
    `${CONSULTA_BASE} WHERE a.viaje_id = ? ORDER BY a.fecha ASC, a.hora ASC, a.id ASC`,
    [viajeId]
  );
  return rows.map((fila) => Actividad.desdeFila(fila));
}

export async function buscarPorIdYViaje(viajeId: string, actividadId: string): Promise<Actividad | null> {
  validarId(viajeId, 'viaje');
  validarId(actividadId, 'actividad');
  const [rows] = await db.execute<RowDataPacket[]>(
    `${CONSULTA_BASE} WHERE a.id = ? AND a.viaje_id = ?`,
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
    `INSERT INTO actividades
      (viaje_id, titulo, descripcion, lugar, categoria, fecha, hora, hora_fin, costo_estimado, responsable_id, creado_por)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      viajeId,
      datos.titulo,
      datos.descripcion,
      datos.lugar,
      datos.categoria,
      datos.fecha,
      datos.hora,
      datos.hora_fin,
      datos.costo_estimado,
      datos.responsable_id,
      creadoPor,
    ]
  );
  const creada = await buscarPorIdYViaje(viajeId, String(res.insertId));
  if (!creada) throw new Error('No se pudo recuperar la actividad creada.');
  return creada;
}

export async function actualizar(viajeId: string, actividadId: string, datos: DatosActividad): Promise<Actividad | null> {
  validarId(viajeId, 'viaje');
  validarId(actividadId, 'actividad');
  validarDatos(datos);
  await db.execute<ResultSetHeader>(
    `UPDATE actividades
      SET titulo = ?, descripcion = ?, lugar = ?, categoria = ?, fecha = ?, hora = ?, hora_fin = ?,
        costo_estimado = ?, responsable_id = ?
      WHERE id = ? AND viaje_id = ?`,
    [
      datos.titulo,
      datos.descripcion,
      datos.lugar,
      datos.categoria,
      datos.fecha,
      datos.hora,
      datos.hora_fin,
      datos.costo_estimado,
      datos.responsable_id,
      actividadId,
      viajeId,
    ]
  );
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
